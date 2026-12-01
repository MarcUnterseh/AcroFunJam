import {
  fail,
  ok,
  type PoseSummary,
  type Repertoire,
  type Result,
  type TransitionSummary,
} from '@acrofunjam/core';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FakeAuthGateway, FakeRepertoireGateway, renderSite } from '../test/site-harness';

// Story 15b « Ce que je sais faire » (docs/design/ecrans/15b-ce-que-je-sais-faire.md, rangee-repertoire.md,
// champ-recherche.md): R1 to R10, R12, R13, D3 to D7, UX-89 to UX-110.

const pose = (id: string, name: string, overrides: Partial<PoseSummary> = {}): PoseSummary => ({
  id,
  name,
  baseDifficulty: 'discovery',
  flyerDifficulty: 'beginner',
  canStartFlow: true,
  canEndFlow: true,
  tags: [],
  thumbnail: null,
  ...overrides,
});

const bird = pose('pose-bird', 'Bird', { thumbnail: '/catalog/photos/bird/thumbnail' });
const star = pose('pose-star', 'Star', { baseDifficulty: 'advanced' });
const throne = pose('pose-throne', 'Throne');
const ref = ({ id, name }: PoseSummary) => ({ id, name });

const transition = (
  id: string,
  from: PoseSummary,
  to: PoseSummary,
  name: string | null = null,
  overrides: Partial<TransitionSummary> = {},
): TransitionSummary => ({
  id,
  name,
  fromPose: ref(from),
  toPose: ref(to),
  baseDifficulty: 'beginner',
  flyerDifficulty: 'beginner',
  ...overrides,
});

const birdToThrone = transition('t-bird-throne', bird, throne, null, { flyerDifficulty: 'discovery' });
const ninjaStar = transition('t-ninja-star', star, star, 'Ninja Star', {
  baseDifficulty: 'advanced',
  flyerDifficulty: 'advanced',
});
const throneToBird = transition('t-throne-bird', throne, bird);

const alice = () => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'alice@example.org', capabilities: ['propose', 'keep-repertoire'] };
  return gateway;
};

const knowing = (overrides: Partial<Repertoire>): Repertoire => ({
  poses: [],
  transitions: [],
  ...overrides,
});

type CatalogAnswers = {
  poses?: () => Promise<Result<readonly PoseSummary[]>>;
  transitions?: () => Promise<Result<readonly TransitionSummary[]>>;
};

const open = (
  path = '/je-sais-faire',
  {
    gateway = alice(),
    repertoire = new FakeRepertoireGateway(),
    catalog = {},
  }: { gateway?: FakeAuthGateway; repertoire?: FakeRepertoireGateway; catalog?: CatalogAnswers } = {},
) =>
  renderSite(path, {
    gateway,
    repertoire,
    catalog: {
      listPublishedPoses: catalog.poses ?? (async () => ok([bird, star, throne])),
      listPublishedTransitions:
        catalog.transitions ?? (async () => ok([birdToThrone, ninjaStar, throneToBird])),
    },
  });

const box = (name: string) => screen.findByRole('checkbox', { name });
const section = (name: string) => screen.getByRole('region', { name });
const rowsOf = (name: string) => within(section(name)).queryAllByRole('listitem');
const rowNames = (name: string) =>
  rowsOf(name).map((row) => within(row).getAllByRole('link')[0]!.textContent);
const unreachable = fail({ code: 'catalog.unreachable', message: 'Indisponible.' });
const plain = (text: string | null | undefined) => text?.replace(/\s+/g, ' ').trim();
const spaces = (text: string) => text.replace(/\s+/g, ' ').trim();
const announcements = () => screen.getAllByRole('status').map((status) => plain(status.textContent));
const ready = () => box('Je sais faire Bird en base');
const counter = () => document.querySelector<HTMLElement>('.repertoire-count')!;

describe('The page « Ce que je sais faire »: access (R1)', () => {
  it('should send a visitor to the sign-in page with a line of context, then bring them back', async () => {
    const gateway = new FakeAuthGateway();
    open('/je-sais-faire', { gateway });

    expect(
      await screen.findByText('Connecte-toi pour noter les poses et les transitions que tu sais faire.'),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'alice@example.org');
    await userEvent.type(screen.getByLabelText('Mot de passe', { exact: true }), 'secret-secret');
    gateway.signIn = async ({ email }) => {
      gateway.account = { email, capabilities: ['propose', 'keep-repertoire'] };
      return ok(undefined);
    };
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ce que je sais faire' }),
    ).toBeInTheDocument();
  });

  it('should be titled « Ce que je sais faire – AcroFunJam »', async () => {
    open();

    await ready();
    expect(document.title).toBe('Ce que je sais faire – AcroFunJam');
  });
});

describe('The page « Ce que je sais faire »: what it presents (R2, R3, R12)', () => {
  it('should present the poses in the order given, checked as the repertoire says', async () => {
    open('/je-sais-faire', {
      repertoire: new FakeRepertoireGateway(
        knowing({
          poses: [
            { ...ref(throne), practiceRoles: ['base', 'flyer'] },
            { ...ref(bird), practiceRoles: ['flyer'] },
          ],
        }),
      ),
    });

    expect(await box('Je sais faire Bird en flyer')).toBeChecked();
    expect(rowNames('Poses')).toEqual(['Bird', 'Star', 'Throne']);
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Bird en base' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).toBeChecked();
    expect(screen.getByRole('group', { name: 'Je sais faire Bird' })).toBeInTheDocument();
  });

  it('should group the transitions under « Depuis … », each read by its end pose or its name', async () => {
    open();

    await ready();
    const transitions = section('Transitions');
    expect(
      within(transitions)
        .getAllByRole('heading', { level: 3 })
        .map((title) => title.textContent),
    ).toEqual(['Depuis Bird', 'Depuis Star', 'Depuis Throne']);
    expect(rowNames('Transitions')).toEqual(['Vers Throne', 'Ninja Star, vers Star', 'Vers Bird']);
    expect(
      screen.getByRole('checkbox', { name: 'Je sais faire la transition de Bird vers Throne en base' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Je sais faire la transition Ninja Star en flyer' }),
    ).toBeInTheDocument();
  });

  it('should present the difficulties of each element, the role written', async () => {
    open();

    await ready();
    const ninja = rowsOf('Transitions')[1]!;
    expect(
      within(ninja)
        .getAllByRole('term')
        .map((term) => term.textContent),
    ).toEqual(['Base', 'Flyer']);
    expect(plain(ninja.querySelector('dl')?.textContent)).toBe('BaseAvancéFlyerAvancé');
  });

  it('should show the thumbnail of a pose with a photo, decorative, and none for a pose without photo nor for a transition', async () => {
    const { container } = open();

    await ready();
    const [birdRow, starRow] = rowsOf('Poses');
    expect(birdRow!.querySelector('img')).toHaveAttribute('src', '/catalog/photos/bird/thumbnail');
    expect(birdRow!.querySelector('img')).toHaveAttribute('alt', '');
    expect(starRow!.querySelector('img')).toBeNull();
    expect(container.querySelector('.repertoire-list--transitions img')).toBeNull();
  });

  it('should lead a pose to its page, and a transition to it on the page of its start pose', async () => {
    open();

    await ready();
    expect(within(section('Poses')).getByRole('link', { name: 'Bird' })).toHaveAttribute(
      'href',
      '/poses/pose-bird',
    );
    expect(within(section('Transitions')).getByRole('link', { name: 'Vers Bird' })).toHaveAttribute(
      'href',
      '/poses/pose-throne#transition-depuis-t-throne-bird',
    );
  });

  it('should lead « Ses transitions » to the group of the pose, whose title takes the focus', async () => {
    open();

    await ready();
    await userEvent.click(screen.getByRole('link', { name: 'Ses transitions depuis Bird' }));

    expect(screen.getByRole('heading', { level: 3, name: 'Depuis Bird' })).toHaveFocus();
  });

  it('should not offer « Ses transitions » for a pose whose group is not presented', async () => {
    open('/je-sais-faire', {
      catalog: { poses: async () => ok([bird, pose('pose-leaf', 'Folded Leaf'), star, throne]) },
    });

    await ready();
    expect(screen.queryByRole('link', { name: 'Ses transitions depuis Folded Leaf' })).toBeNull();
  });

  it('should say that the catalog has no transition yet', async () => {
    open('/je-sais-faire', { catalog: { transitions: async () => ok([]) } });

    await ready();
    expect(
      within(section('Transitions')).getByText('Le catalogue ne contient encore aucune transition.'),
    ).toBeVisible();
  });
});

describe('The page « Ce que je sais faire »: loading and failures (R9)', () => {
  it('should present no box while the repertoire is loading, then everything at once', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set('held');
    open('/je-sais-faire', { repertoire });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ce que je sais faire' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(repertoire.reads).toBe(1));
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(document.querySelector('.repertoire-skeleton')).toHaveAttribute('aria-hidden', 'true');
    await act(async () => repertoire.readings.release(ok(knowing({}))));

    expect(await ready()).toBeInTheDocument();
  });

  it('should hold an empty status from the start, then tell the loading after about a second', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set('held');
    open('/je-sais-faire', { repertoire });

    await waitFor(() => expect(repertoire.reads).toBe(1));
    const status = document.querySelector('.repertoire-status');
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toBeEmptyDOMElement();
    await waitFor(() => expect(status).toHaveTextContent('Chargement de ce que tu sais faire…'), {
      timeout: 2000,
    });
    await act(async () => repertoire.readings.release(ok(knowing({}))));
  });

  it('should tell that the repertoire cannot be loaded, with « Réessayer », and no box', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set(fail({ kind: 'unreachable' }), 'recorded');
    open('/je-sais-faire', { repertoire });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie.',
    );
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Poses' })).toHaveFocus());
  });

  it('should tell that the catalog cannot be loaded first, even when the repertoire fails too', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set(fail({ kind: 'unreachable' }));
    let answers = 0;
    open('/je-sais-faire', {
      repertoire,
      catalog: { transitions: async () => (answers++ === 0 ? unreachable : ok([birdToThrone])) },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger le catalogue. Vérifie ta connexion Internet, puis réessaie.',
    );
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('should load the catalog again with « Réessayer », the title « Poses » taking the focus', async () => {
    let answers = 0;
    open('/je-sais-faire', {
      catalog: { poses: async () => (answers++ === 0 ? unreachable : ok([bird, star, throne])) },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger le catalogue.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Poses' })).toHaveFocus());
    expect(rowNames('Poses')).toEqual(['Bird', 'Star', 'Throne']);
  });
});

describe('The page « Ce que je sais faire »: checking (R4, R5)', () => {
  it('should declare and withdraw the mastery as the boxes are checked and unchecked', async () => {
    const repertoire = new FakeRepertoireGateway(
      knowing({ transitions: [{ ...throneToBird, practiceRoles: ['flyer'] }] }),
    );
    open('/je-sais-faire', { repertoire });

    await userEvent.click(await box('Je sais faire Bird en base'));
    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en flyer'));

    expect(repertoire.sent).toEqual([
      { change: 'declare', item: { kind: 'pose', id: 'pose-bird' }, role: 'base' },
      { change: 'withdraw', item: { kind: 'transition', id: 't-throne-bird' }, role: 'flyer' },
    ]);
  });

  it('should put the box back and tell the failure under its row when AcroFunJam is unreachable', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'unreachable' }));
    open('/je-sais-faire', { repertoire });

    await userEvent.click(await ready());

    const row = rowsOf('Poses')[0]!;
    expect(await within(row).findByRole('alert')).toHaveTextContent(
      "Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable.",
    );
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Bird en base' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Bird en base' })).toHaveFocus();
  });

  it('should replace the body by the invitation, keeping the view and the search, when the session expired', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'unauthenticated' }));
    open('/je-sais-faire?vue=je-sais-faire&recherche=bird', {
      repertoire: Object.assign(repertoire, {
        recorded: knowing({ poses: [{ ...ref(bird), practiceRoles: ['flyer'] }] }),
      }),
    });

    await userEvent.click(await ready());

    const main = screen.getByRole('main');
    expect(
      await within(main).findByText(
        'Connecte-toi pour noter les poses et les transitions que tu sais faire.',
      ),
    ).toBeInTheDocument();
    expect(within(main).getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      `/connexion?retour=${encodeURIComponent('/je-sais-faire?vue=je-sais-faire&recherche=bird')}`,
    );
    expect(within(main).queryAllByRole('checkbox')).toHaveLength(0);
    expect(within(main).queryByRole('searchbox')).toBeNull();
  });

  it('should suggest checking the poses of a transition, check them where they are and give the focus back', async () => {
    const repertoire = new FakeRepertoireGateway();
    open('/je-sais-faire', { repertoire });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));
    expect(
      within(screen.getByRole('main')).getByText(/^Et ses poses, tu sais les faire en base/),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en base' }));

    expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Bird en base' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Je sais faire la transition de Throne vers Bird en base' }),
    ).toHaveFocus();
  });
});

describe('The page « Ce que je sais faire »: the counter (R8)', () => {
  it('should count the repertoire by role, following the boxes', async () => {
    open('/je-sais-faire', {
      repertoire: new FakeRepertoireGateway(knowing({ poses: [{ ...ref(bird), practiceRoles: ['base'] }] })),
    });

    await ready();
    expect(plain(counter().textContent)).toBe('En base : 1 pose. En flyer : rien de coché.');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Je sais faire Star en flyer' }));

    expect(plain(counter().textContent)).toBe('En base : 1 pose. En flyer : 1 pose.');
  });

  it('should count the whole repertoire during a search', async () => {
    open('/je-sais-faire?recherche=bird', {
      repertoire: new FakeRepertoireGateway(
        knowing({
          poses: [
            { ...ref(bird), practiceRoles: ['base'] },
            { ...ref(star), practiceRoles: ['base'] },
          ],
        }),
      ),
    });

    await ready();
    expect(plain(counter().textContent)).toBe('En base : 2 poses. En flyer : rien de coché.');
  });
});

describe('The page « Ce que je sais faire »: the views (R6)', () => {
  const knowingBirdAndNinja = () =>
    new FakeRepertoireGateway(
      knowing({
        poses: [{ ...ref(bird), practiceRoles: ['flyer'] }],
        transitions: [{ ...ninjaStar, practiceRoles: ['base'] }],
      }),
    );

  it('should present only what is checked in the view « Seulement ce que je sais faire »', async () => {
    open('/je-sais-faire', { repertoire: knowingBirdAndNinja() });

    await ready();
    await userEvent.click(screen.getByRole('radio', { name: 'Seulement ce que je sais faire' }));

    expect(rowNames('Poses')).toEqual(['Bird']);
    expect(rowNames('Transitions')).toEqual(['Ninja Star, vers Star']);
    expect(screen.getByRole('radio', { name: 'Seulement ce que je sais faire' })).toHaveFocus();
    await waitFor(() =>
      expect(announcements()).toContain('Seulement ce que je sais faire : 1 pose et 1 transition.'),
    );
  });

  it('should keep an element unchecked in the restricted view until the view changes', async () => {
    open('/je-sais-faire?vue=je-sais-faire', { repertoire: knowingBirdAndNinja() });

    await userEvent.click(await box('Je sais faire Bird en flyer'));

    expect(rowNames('Poses')).toEqual(['Bird']);
  });

  it('should invite to see the whole catalog when nothing is checked, the counter hidden', async () => {
    open('/je-sais-faire?vue=je-sais-faire');

    expect(await screen.findByText("Tu n'as encore coché aucune pose ni aucune transition.")).toBeVisible();
    expect(document.querySelector('.repertoire-count')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Voir tout le catalogue' }));

    expect(screen.getByRole('radio', { name: 'Tout le catalogue' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Tout le catalogue' })).toHaveFocus();
    expect(rowNames('Poses')).toEqual(['Bird', 'Star', 'Throne']);
  });

  it('should insert nothing in the restricted view when the suggestion is accepted', async () => {
    open('/je-sais-faire?vue=je-sais-faire', {
      repertoire: new FakeRepertoireGateway(
        knowing({ transitions: [{ ...throneToBird, practiceRoles: ['base'] }] }),
      ),
    });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en flyer'));
    await userEvent.click(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en flyer' }));

    expect(screen.queryByRole('region', { name: 'Poses' })).toBeNull();
    expect(rowNames('Transitions')).toEqual(['Vers Bird']);
  });
});

describe('The page « Ce que je sais faire »: leaving it and coming back (UX-99)', () => {
  const poseLink = (name: string) => within(section('Poses')).getByRole('link', { name });

  it('should tell a failure that comes after leaving the page, and show it again under its row on coming back', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set('held');
    const { router } = open('/je-sais-faire', { repertoire });

    await userEvent.click(await ready());
    await userEvent.click(poseLink('Bird'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/poses/pose-bird'));
    await act(async () => repertoire.changes.release(fail({ kind: 'unreachable' })));

    await waitFor(() =>
      expect(announcements().join(' ')).toContain(
        "Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable.",
      ),
    );
    await act(() => router.navigate(-1));
    const row = rowsOf('Poses')[0]!;
    expect(within(row).getByRole('alert')).toHaveTextContent(
      "Impossible d'enregistrer que tu sais faire Bird en base : AcroFunJam est injoignable.",
    );
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Bird en base' })).not.toBeChecked();
  });

  it('should come back from a pose at once, without the silhouette, the focus on the link left', async () => {
    const { router } = open();

    await ready();
    await userEvent.click(poseLink('Star'));
    await waitFor(() => expect(router.state.location.pathname).toBe('/poses/pose-star'));
    await act(() => router.navigate(-1));

    expect(document.querySelector('.repertoire-skeleton')).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Star en base' })).toBeInTheDocument();
    await waitFor(() => expect(poseLink('Star')).toHaveFocus());
  });
});

describe('The page « Ce que je sais faire »: the search (R7, R13)', () => {
  const search = () => screen.getByRole('searchbox', { name: 'Rechercher une pose ou une transition' });

  it('should restrict both sections while typing, a transition matching by one of its poses', async () => {
    const { router } = open();

    await ready();
    await userEvent.type(search(), 'bird');

    expect(rowNames('Poses')).toEqual(['Bird']);
    expect(rowNames('Transitions')).toEqual(['Vers Throne', 'Vers Bird']);
    expect(router.state.location.search).toBe('?recherche=bird');
    expect(router.state.historyAction).toBe('REPLACE');
    await waitFor(() => expect(announcements()).toContain('1 pose et 2 transitions correspondent.'), {
      timeout: 2000,
    });
  });

  it('should say that a section has no match, and that nothing matches', async () => {
    open();

    await ready();
    await userEvent.type(search(), 'NINJA');
    expect(
      within(section('Poses')).getByText('Aucune pose ne correspond à « NINJA ».', { normalizer: spaces }),
    ).toBeVisible();
    await userEvent.clear(search());
    await userEvent.type(search(), 'Hand to Hand');

    expect(
      screen.getByText('Aucune pose ni aucune transition ne correspond à « Hand to Hand ».', {
        normalizer: spaces,
      }),
    ).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Poses' })).toBeNull();
  });

  it('should speak of what the person knows when searching in the restricted view', async () => {
    open('/je-sais-faire?vue=je-sais-faire', {
      repertoire: new FakeRepertoireGateway(
        knowing({
          poses: [{ ...ref(bird), practiceRoles: ['base'] }],
          transitions: [
            { id: birdToThrone.id, name: null, fromPose: ref(bird), toPose: ref(throne), practiceRoles: ['base'] },
          ],
        }),
      ),
    });

    await ready();
    await userEvent.type(search(), 'throne');

    expect(
      within(section('Poses')).getByText('Aucune pose que tu sais faire ne correspond à « throne ».', {
        normalizer: spaces,
      }),
    ).toBeVisible();
    await waitFor(() => expect(announcements()).toContain('1 transition que tu sais faire correspond.'), {
      timeout: 2000,
    });
  });

  it('should clear the search with its button or with « Échap », the focus kept in the field', async () => {
    open('/je-sais-faire?recherche=bird');

    await ready();
    expect(search()).toHaveValue('bird');
    await userEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }));
    expect(search()).toHaveValue('');
    expect(search()).toHaveFocus();
    await userEvent.type(search(), 'star{Escape}');

    expect(search()).toHaveValue('');
    expect(rowNames('Poses')).toEqual(['Bird', 'Star', 'Throne']);
  });

  it('should offer to search the whole catalog when nothing known matches', async () => {
    open('/je-sais-faire?vue=je-sais-faire&recherche=bird', {
      repertoire: new FakeRepertoireGateway(knowing({ poses: [{ ...ref(star), practiceRoles: ['base'] }] })),
    });

    expect(
      await screen.findByText(
        'Aucune pose ni aucune transition que tu sais faire ne correspond à « bird ».',
        {
          normalizer: spaces,
        },
      ),
    ).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Chercher dans tout le catalogue' }));

    expect(rowNames('Poses')).toEqual(['Bird']);
    expect(search()).toHaveValue('bird');
  });

  it('should recompute the restricted view on a new search', async () => {
    open('/je-sais-faire?vue=je-sais-faire', {
      repertoire: new FakeRepertoireGateway(
        knowing({
          poses: [
            { ...ref(bird), practiceRoles: ['base'] },
            { ...ref(star), practiceRoles: ['base'] },
          ],
        }),
      ),
    });

    await userEvent.click(await box('Je sais faire Bird en base'));
    await userEvent.type(search(), 'r');

    expect(rowNames('Poses')).toEqual(['Star']);
  });

  it('should follow the address when it changes from outside the page, as with the link of the header', async () => {
    open('/je-sais-faire?vue=je-sais-faire&recherche=bird', {
      repertoire: new FakeRepertoireGateway(knowing({ poses: [{ ...ref(bird), practiceRoles: ['base'] }] })),
    });

    expect(await screen.findByRole('radio', { name: 'Seulement ce que je sais faire' })).toBeChecked();
    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Compte' })).getByRole('link', { name: 'Ce que je sais faire' }),
    );

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Tout le catalogue' })).toBeChecked());
    expect(search()).toHaveValue('');
    expect(rowNames('Poses')).toEqual(['Bird', 'Star', 'Throne']);
  });

  it('should find the view and the search again when coming back from the page of a pose', async () => {
    const { router } = open('/je-sais-faire?vue=je-sais-faire&recherche=bird', {
      repertoire: new FakeRepertoireGateway(knowing({ poses: [{ ...ref(bird), practiceRoles: ['base'] }] })),
    });

    await userEvent.click(
      within(await screen.findByRole('region', { name: 'Poses' })).getByRole('link', { name: 'Bird' }),
    );
    await act(() => router.navigate(-1));

    expect(await screen.findByRole('radio', { name: 'Seulement ce que je sais faire' })).toBeChecked();
    expect(search()).toHaveValue('bird');
  });
});
