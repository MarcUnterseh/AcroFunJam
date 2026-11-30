import { fail, ok, type LinkedTransition, type PosePage, type Repertoire } from '@acrofunjam/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  FakeAuthGateway,
  FakePosePageGateway,
  FakeRepertoireGateway,
  renderSite,
} from '../test/site-harness';

// Story 15 « Déclarer ce que je maîtrise » (à l'écran : « Je sais faire »), on the page of a pose
// (docs/design/ecrans/15-je-sais-faire.md, bloc-je-sais-faire.md): M9, M10, M11, M15, M16.

const throneRef = { id: 'pose-throne', name: 'Throne' };
const birdRef = { id: 'pose-bird', name: 'Bird' };
const starRef = { id: 'pose-star', name: 'Star' };

const linked = (overrides: Partial<LinkedTransition>): LinkedTransition => ({
  id: 't-throne-bird',
  otherPose: birdRef,
  name: null,
  baseDifficulty: 'beginner',
  flyerDifficulty: 'beginner',
  description: null,
  tags: [],
  videos: [],
  ...overrides,
});

const aPage = (overrides: Partial<PosePage>): PosePage => ({
  ...throneRef,
  baseDifficulty: 'beginner',
  flyerDifficulty: 'discovery',
  canStartFlow: true,
  canEndFlow: true,
  transitionsFrom: [],
  transitionsTo: [],
  tags: [],
  pendingRevision: false,
  ...overrides,
});

const throne = aPage({ transitionsFrom: [linked({})] });
const ninjaStar = linked({ id: 't-ninja-star', name: 'Ninja Star', otherPose: starRef });
const star = aPage({ ...starRef, transitionsFrom: [ninjaStar], transitionsTo: [ninjaStar] });

const alice = () => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'alice@example.org', capabilities: ['propose', 'keep-repertoire'] };
  return gateway;
};

const open = ({
  page = throne,
  gateway = alice(),
  repertoire = new FakeRepertoireGateway(),
}: { page?: PosePage; gateway?: FakeAuthGateway; repertoire?: FakeRepertoireGateway } = {}) =>
  renderSite(`/poses/${page.id}`, { posePage: new FakePosePageGateway(ok(page)), gateway, repertoire });

const box = (name: string) => screen.findByRole('checkbox', { name });

/** What the polite live region told, spaces normalised (a narrow no-break space reads as a space). */
const announcements = () =>
  screen.getAllByRole('status').map((status) => status.textContent?.replace(/\s+/g, ' ').trim());

const mastered = (overrides: Partial<Repertoire>): Repertoire => ({
  poses: [],
  transitions: [],
  ...overrides,
});

describe('The boxes « Je sais faire » of the page of a pose', () => {
  it('should check the boxes of the pose and of its transitions as the repertoire says', async () => {
    open({
      repertoire: new FakeRepertoireGateway(
        mastered({
          poses: [{ ...throneRef, practiceRoles: ['base'] }],
          transitions: [
            {
              id: 't-throne-bird',
              name: null,
              fromPose: throneRef,
              toPose: birdRef,
              practiceRoles: ['flyer'],
            },
          ],
        }),
      ),
    });

    expect(await box('Je sais faire Throne en base')).toBeChecked();
    expect(await box('Je sais faire Throne en flyer')).not.toBeChecked();
    expect(await box('Je sais faire la transition de Throne vers Bird en base')).not.toBeChecked();
    expect(await box('Je sais faire la transition de Throne vers Bird en flyer')).toBeChecked();
  });

  it('should tell once, under the legend of the pose, that the boxes are recorded as soon as they are checked', async () => {
    open();

    const pose = (await box('Je sais faire Throne en base')).closest('fieldset')!;
    expect(pose).toHaveAccessibleName('Je sais faire');
    expect(pose).toHaveAccessibleDescription('Enregistré dès que tu coches.');
    expect(screen.getAllByText('Enregistré dès que tu coches.')).toHaveLength(1);
  });

  it('should declare the mastery as soon as the box is checked, then read the repertoire again', async () => {
    const repertoire = new FakeRepertoireGateway();
    open({ repertoire });

    await userEvent.click(await box('Je sais faire Throne en flyer'));

    expect(repertoire.sent).toEqual([
      { change: 'declare', item: { kind: 'pose', id: 'pose-throne' }, role: 'flyer' },
    ]);
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en flyer' })).toBeChecked();
    await waitFor(() => expect(repertoire.reads).toBe(2));
  });

  it('should withdraw the mastery of a transition when its box is unchecked', async () => {
    const repertoire = new FakeRepertoireGateway(
      mastered({
        transitions: [
          { id: 't-throne-bird', name: null, fromPose: throneRef, toPose: birdRef, practiceRoles: ['base'] },
        ],
      }),
    );
    open({ repertoire });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    expect(repertoire.sent).toEqual([
      { change: 'withdraw', item: { kind: 'transition', id: 't-throne-bird' }, role: 'base' },
    ]);
  });

  it('should keep the place of the frame of the pose with an inert silhouette, without any box, while loading', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set('held');
    open({ repertoire });

    expect(await screen.findByRole('heading', { level: 1, name: 'Throne' })).toBeInTheDocument();
    const silhouette = document.querySelector('.mastery-panel--loading');
    expect(silhouette).toHaveAttribute('aria-hidden', 'true');
    expect(silhouette!.querySelector('input, button, a, [tabindex]')).toBeNull();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByText(/Connecte-toi pour noter/)).not.toBeInTheDocument();
  });

  it('should keep both boxes checked when they are checked quickly while the repertoire is read slowly', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set('recorded', 'held');
    open({ repertoire });
    const base = await box('Je sais faire Throne en base');
    const flyer = await box('Je sais faire Throne en flyer');

    await userEvent.click(base);
    await userEvent.click(flyer);
    await waitFor(() => expect(repertoire.reads).toBe(3));

    expect(base).toBeChecked();
    expect(flyer).toBeChecked();
    repertoire.readings.release(ok(repertoire.recorded));
    repertoire.readings.release(ok(repertoire.recorded));
    await waitFor(() => expect(flyer).toBeChecked());
    expect(base).toBeChecked();
  });

  it('should show the box as recorded even when the repertoire cannot be read again', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set('recorded', fail({ kind: 'unreachable' }));
    open({ repertoire });

    await userEvent.click(await box('Je sais faire Throne en base'));
    await waitFor(() => expect(repertoire.reads).toBe(2));

    expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('A mastery that could not be recorded (M11)', () => {
  it('should uncheck the box again and say why under the block when AcroFunJam is unreachable', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'unreachable' }), ok(undefined));
    open({ repertoire });

    const base = await box('Je sais faire Throne en base');
    await userEvent.click(base);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      "Impossible d'enregistrer que tu sais faire Throne en base : AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie.",
    );
    expect(base).not.toBeChecked();
    expect(base).toHaveFocus();

    await userEvent.click(base);
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('should name the transition in the message when unchecking it fails', async () => {
    const repertoire = new FakeRepertoireGateway(
      mastered({
        transitions: [
          { id: 't-throne-bird', name: null, fromPose: throneRef, toPose: birdRef, practiceRoles: ['flyer'] },
        ],
      }),
    );
    repertoire.changes.set(fail({ kind: 'unreachable' }));
    open({ repertoire });

    const flyer = await box('Je sais faire la transition de Throne vers Bird en flyer');
    await userEvent.click(flyer);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de retirer la transition de Throne vers Bird en flyer de ce que tu sais faire : AcroFunJam est injoignable.',
    );
    expect(flyer).toBeChecked();
    expect(within(flyer.closest('li')!).getByRole('alert')).toBeInTheDocument();
  });

  it('should say in the banner what was not recorded, and give it the focus, when the session expired', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'unauthenticated' }));
    open({ repertoire });

    await userEvent.click(await box('Je sais faire Throne en base'));

    const banner = await screen.findByRole('region', { name: 'Session expirée' });
    expect(banner).toHaveTextContent(
      "Ta session a expiré : ton choix pour Throne en base n'a pas été enregistré. Se connecter",
    );
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(
      screen.getByText('Connecte-toi pour noter les poses et les transitions que tu sais faire.'),
    ).toBeVisible();
    // Told once, by the banner: no other alert.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(within(banner).getByRole('link', { name: 'Se connecter' })).toHaveFocus());
    expect(announcements()).toContain(
      "Ta session a expiré : ton choix pour Throne en base n'a pas été enregistré. Tu peux te reconnecter.",
    );
  });

  it('should name the transition in the banner when the session expired while checking it', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'unauthenticated' }));
    open({ repertoire });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en flyer'));

    expect(await screen.findByRole('region', { name: 'Session expirée' })).toHaveTextContent(
      "Ta session a expiré : ton choix pour la transition de Throne vers Bird en flyer n'a pas été enregistré.",
    );
  });

  it('should say the pose is no longer in the catalog, and ask to reload the page', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'not-found' }));
    open({ repertoire });

    await userEvent.click(await box('Je sais faire Throne en base'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Impossible d'enregistrer que tu sais faire Throne en base : cette pose n'est plus dans le catalogue. Recharge la page pour le voir à jour.",
    );
  });
});

describe('A visitor (M10)', () => {
  it('should be invited once to sign in, coming back to the page, without any box', async () => {
    const repertoire = new FakeRepertoireGateway();
    open({ gateway: new FakeAuthGateway(), repertoire });

    const invitation = await screen.findByText(
      'Connecte-toi pour noter les poses et les transitions que tu sais faire.',
    );
    const link = within(invitation.parentElement!).getByRole('link', { name: 'Se connecter' });
    expect(link).toHaveAttribute('href', '/connexion?retour=%2Fposes%2Fpose-throne');
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(repertoire.reads).toBe(0);
  });
});

describe('A repertoire that cannot be loaded (M16)', () => {
  it('should say so with « Réessayer » in place of the block, without any box, then show them once loaded', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set(fail({ kind: 'unreachable' }), 'recorded');
    open({ repertoire });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie.',
    );
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await box('Je sais faire Throne en base')).not.toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should give the focus to the first box once « Réessayer » loaded the repertoire', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set(fail({ kind: 'unreachable' }), 'recorded');
    open({ repertoire });

    await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));

    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).toHaveFocus(),
    );
  });

  it('should read the message again at each new failure of « Réessayer »', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.readings.set(fail({ kind: 'unreachable' }));
    open({ repertoire });
    const first = await screen.findByRole('alert');

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => expect(repertoire.reads).toBe(2));
    await screen.findByRole('button', { name: 'Réessayer' });
    expect(screen.getByRole('alert')).not.toBe(first);
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger ce que tu sais faire.');
  });
});

describe('The suggestion of the poses (M15)', () => {
  it('should suggest checking the poses of a transition just checked, in the same role, without checking them', async () => {
    open();

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    expect(screen.getByText('Et ses poses, tu sais les faire en base ?')).toBeVisible();
    expect(announcements()).toContain(
      'Et ses poses, tu sais les faire en base ? Cocher aussi Throne et Bird en base',
    );
    expect(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en base' })).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).not.toBeChecked();
  });

  it('should name only the poses not yet checked in the role', async () => {
    open({
      repertoire: new FakeRepertoireGateway(mastered({ poses: [{ ...throneRef, practiceRoles: ['base'] }] })),
    });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    expect(screen.getByRole('button', { name: 'Cocher aussi Bird en base' })).toBeVisible();
  });

  it('should suggest nothing when both poses are checked in the role', async () => {
    open({
      repertoire: new FakeRepertoireGateway(
        mastered({
          poses: [
            { ...birdRef, practiceRoles: ['flyer'] },
            { ...throneRef, practiceRoles: ['flyer'] },
          ],
        }),
      ),
    });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en flyer'));

    expect(screen.queryByRole('button', { name: /^Cocher aussi/ })).not.toBeInTheDocument();
  });

  it('should check the poses in the role when the suggestion is accepted, and then go away', async () => {
    const repertoire = new FakeRepertoireGateway();
    open({ repertoire });
    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    await userEvent.click(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en base' }));

    expect(repertoire.sent.slice(1)).toEqual([
      { change: 'declare', item: { kind: 'pose', id: 'pose-throne' }, role: 'base' },
      { change: 'declare', item: { kind: 'pose', id: 'pose-bird' }, role: 'base' },
    ]);
    expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).toBeChecked();
    expect(screen.queryByRole('button', { name: /^Cocher aussi/ })).not.toBeInTheDocument();
  });

  it('should go away when the transition is unchecked', async () => {
    open();
    const transitionBase = await box('Je sais faire la transition de Throne vers Bird en base');
    await userEvent.click(transitionBase);

    await userEvent.click(transitionBase);

    expect(screen.queryByRole('button', { name: /^Cocher aussi/ })).not.toBeInTheDocument();
  });

  it('should give the focus back to the box of the transition, and tell what was checked, once accepted', async () => {
    open();
    const transitionBase = await box('Je sais faire la transition de Throne vers Bird en base');
    await userEvent.click(transitionBase);

    await userEvent.click(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en base' }));

    expect(transitionBase).toHaveFocus();
    expect(announcements()).toContain('Throne et Bird cochées en base');
  });

  it('should go away when the transition could not be recorded in the role suggested', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(fail({ kind: 'unreachable' }));
    open({ repertoire });

    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Impossible d'enregistrer que tu sais faire la transition de Throne vers Bird en base",
    );
    expect(screen.queryByRole('button', { name: /^Cocher aussi/ })).not.toBeInTheDocument();
  });

  it('should keep saying which pose could not be recorded while another one is', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(ok(undefined), fail({ kind: 'unreachable' }), ok(undefined));
    open({ repertoire });
    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    await userEvent.click(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en base' }));

    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'Je sais faire Throne en base' })).not.toBeChecked(),
    );
    await waitFor(() => expect(repertoire.sent).toHaveLength(3));
    await waitFor(() => expect(repertoire.reads).toBeGreaterThanOrEqual(3));
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Impossible d'enregistrer que tu sais faire Throne en base",
    );
  });

  it('should say each pose that could not be recorded', async () => {
    const repertoire = new FakeRepertoireGateway();
    repertoire.changes.set(ok(undefined), fail({ kind: 'unreachable' }));
    open({ repertoire });
    await userEvent.click(await box('Je sais faire la transition de Throne vers Bird en base'));

    await userEvent.click(screen.getByRole('button', { name: 'Cocher aussi Throne et Bird en base' }));

    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));
    const [throneAlert, birdAlert] = screen.getAllByRole('alert');
    expect(throneAlert).toHaveTextContent("Impossible d'enregistrer que tu sais faire Throne en base");
    expect(birdAlert).toHaveTextContent("Impossible d'enregistrer que tu sais faire Bird en base");
  });

  it('should suggest the only pose of a washing machine, under the block that was checked', async () => {
    open({ page: star });
    const [from] = await screen.findAllByRole('checkbox', {
      name: 'Je sais faire la transition Ninja Star en base',
    });

    await userEvent.click(from!);

    expect(screen.getAllByRole('button', { name: 'Cocher aussi Star en base' })).toHaveLength(1);
  });
});

describe('A washing machine shown twice (UX-81)', () => {
  it('should check its box in both sections', async () => {
    open({ page: star });
    const [from, to] = await screen.findAllByRole('checkbox', {
      name: 'Je sais faire la transition Ninja Star en base',
    });

    await userEvent.click(from!);

    expect(to).toBeChecked();
  });
});

// Story 15b « Ce que je sais faire » (D8, D5, UX-97).
describe('The page of a pose and the page « Ce que je sais faire »', () => {
  it('should offer « Tout ce que je sais faire » at the end of the block of the pose, outside its group of boxes', async () => {
    open();

    const pose = (await box('Je sais faire Throne en base')).closest('fieldset')!;
    const link = screen.getByRole('link', { name: 'Tout ce que je sais faire' });
    expect(link).toHaveAttribute('href', '/je-sais-faire');
    expect(pose).not.toContainElement(link);
  });

  it('should not offer « Tout ce que je sais faire » to a visitor', async () => {
    open({ gateway: new FakeAuthGateway() });

    expect(await screen.findByText(/Connecte-toi pour noter/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Tout ce que je sais faire' })).toBeNull();
  });

  it('should give the focus to the transition its address names, in the section « Transitions depuis »', async () => {
    renderSite(`/poses/${star.id}#transition-depuis-t-ninja-star`, {
      posePage: new FakePosePageGateway(ok(star)),
      gateway: alice(),
    });

    await waitFor(() =>
      expect(screen.getAllByRole('heading', { level: 3, name: 'Ninja Star' })[0]).toHaveFocus(),
    );
    expect(document.activeElement?.closest('li')).toHaveAttribute('id', 'transition-depuis-t-ninja-star');
  });
});
