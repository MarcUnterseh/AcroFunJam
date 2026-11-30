import { fail, ok, type PosePage } from '@acrofunjam/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  aPosePhoto,
  CurrentLocation,
  FakeAuthGateway,
  FakePhotoProposals,
  FakePosePageGateway,
  renderSite,
} from '../test/site-harness';

// Story 11 « Proposer des photos d'une pose »: the page « Proposer une photo de Throne »
// (docs/design/ecrans/11-proposer-une-photo.md § 2, P22, UX-61 to UX-63, UX-70).

const throne: PosePage = {
  id: 'pose-throne',
  name: 'Throne',
  baseDifficulty: 'beginner',
  flyerDifficulty: 'discovery',
  canStartFlow: true,
  canEndFlow: true,
  transitionsFrom: [],
  transitionsTo: [],
  tags: [],
  pendingRevision: false,
  photos: [],
};

const signedIn = (capabilities: string[] = ['propose']) => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'alice@example.org', capabilities } as FakeAuthGateway['account'];
  return gateway;
};

const open = ({
  photoProposals = new FakePhotoProposals(),
  pose = throne,
  gateway = signedIn(),
}: { photoProposals?: FakePhotoProposals; pose?: PosePage; gateway?: FakeAuthGateway } = {}) => {
  const site = renderSite(
    `/poses/${pose.id}/proposer-une-photo`,
    { posePage: new FakePosePageGateway(ok(pose)), gateway, photoProposals },
    <CurrentLocation />,
  );
  return { ...site, photoProposals, user: userEvent.setup() };
};

const photoFile = () =>
  new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(20).fill(0)])], 'throne-profil.jpg', {
    type: 'image/jpeg',
  });

const fill = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.upload(await screen.findByLabelText('Photo'), photoFile());
  await user.type(screen.getByLabelText('Texte alternatif (facultatif)'), 'Throne vu de profil');
  await user.type(screen.getByLabelText('Crédit'), 'Léa Martin');
  await user.click(screen.getByRole('checkbox'));
};

const title = () => screen.findByRole('heading', { level: 1, name: 'Proposer une photo de Throne' });

describe('the page « Proposer une photo »', () => {
  it('should show the intro, the charter summary and the usage sentence before an unticked rights box', async () => {
    open();
    await title();

    expect(
      await screen.findByText(
        "Un validateur vérifiera ta photo avant qu'elle soit présentée sur la page de Throne.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tous les champs sont obligatoires, sauf le texte alternatif.'),
    ).toBeInTheDocument();
    const charter = screen.getByText("Ce qu'un validateur vérifie").closest('details')!;
    expect(charter).not.toHaveAttribute('open');
    expect(within(charter).getAllByRole('listitem', { hidden: true })).toHaveLength(6);
    const usage = screen.getByText(
      /^Si elle est acceptée, AcroFunJam présente la photo sur la page de Throne/,
    );
    expect(within(usage).getByRole('link', { name: 'contact@acrofunjam.fr' })).toHaveAttribute(
      'href',
      'mailto:contact@acrofunjam.fr',
    );
    const rights = screen.getByRole('checkbox');
    expect(rights).not.toBeChecked();
    expect(rights.getAttribute('aria-describedby')).toContain(usage.id);
    expect(usage.compareDocumentPosition(rights) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Proposer la photo' })).toBeInTheDocument();
  });

  it('should show the pending-limit block instead of the form', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.pending.set(ok({ count: 10, max: 10 }));
    open({ photoProposals });

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Tu as déjà 10 photos en attente de validation, le maximum.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Attends qu'un validateur en traite une, ou retire l'une d'elles depuis tes propositions.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir mes propositions' })).toHaveAttribute(
      'href',
      '/mes-propositions',
    );
    expect(screen.queryByLabelText('Photo')).not.toBeInTheDocument();
  });

  it('should show the pose-full block instead of the form, before the pending limit', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.pending.set(ok({ count: 10, max: 10 }));
    const full = { ...throne, photos: [1, 2, 3, 4, 5].map((n) => aPosePhoto({ id: `photo-${n}` })) };
    open({ photoProposals, pose: full });

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: "Throne a déjà 5 photos, le maximum : il n'est plus possible d'en proposer.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Revenir à Throne' })).toHaveAttribute(
      'href',
      '/poses/pose-throne',
    );
    expect(screen.queryByLabelText('Photo')).not.toBeInTheDocument();
  });

  it('should give the focus to the title of the block when proposing is refused on arrival', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.pending.set(ok({ count: 10, max: 10 }));
    open({ photoProposals });

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Tu as déjà 10 photos en attente de validation, le maximum.',
      }),
    ).toHaveFocus();
  });

  it('should give the focus to the title once the access is known, when proposing is possible', async () => {
    open();

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
    expect(screen.getByLabelText('Crédit')).toBeInTheDocument();
  });

  it('should not offer another photo once the contributor has 10 photos pending', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.pending.set(ok({ count: 9, max: 10 }), ok({ count: 10, max: 10 }));
    const { user } = open({ photoProposals });
    await title();
    await fill(user);

    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    await screen.findByRole('heading', { level: 2, name: 'Merci, ta photo de Throne est envoyée.' });
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Voir mes propositions' })).toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('link', { name: 'Proposer une autre photo de Throne' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('should check the access again and focus the title when proposing another photo', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.pending.set(
      ok({ count: 3, max: 10 }),
      ok({ count: 4, max: 10 }),
      ok({ count: 10, max: 10 }),
    );
    const { user } = open({ photoProposals });
    await title();
    await fill(user);
    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    await user.click(await screen.findByRole('link', { name: 'Proposer une autre photo de Throne' }));

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Tu as déjà 10 photos en attente de validation, le maximum.',
      }),
    ).toHaveFocus();
    expect(screen.queryByLabelText('Photo')).not.toBeInTheDocument();
  });

  it('should focus the title of the page when another photo can be proposed', async () => {
    const { user } = open();
    await title();
    await fill(user);
    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    await user.click(await screen.findByRole('link', { name: 'Proposer une autre photo de Throne' }));

    await screen.findByLabelText('Crédit');
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Proposer une photo de Throne' })).toHaveFocus(),
    );
  });

  it('should send a validator to « Ajouter une photo »', async () => {
    open({ gateway: signedIn(['propose', 'validate-proposals', 'manage-photos']) });

    await waitFor(() =>
      expect(screen.getByLabelText('Adresse courante')).toHaveTextContent(
        '/poses/pose-throne/ajouter-une-photo',
      ),
    );
  });

  it('should send a visitor to the sign-in page, to come back here', async () => {
    open({ gateway: new FakeAuthGateway() });

    await waitFor(() =>
      expect(screen.getByLabelText('Adresse courante')).toHaveTextContent(
        `/connexion?retour=${encodeURIComponent('/poses/pose-throne/proposer-une-photo')}`,
      ),
    );
    expect(await screen.findByText('Connecte-toi pour proposer une photo.')).toBeInTheDocument();
  });

  it('should send the photo, then thank and offer my proposals, another photo, or back to the pose', async () => {
    const { user, photoProposals } = open();
    await title();
    await fill(user);

    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Merci, ta photo de Throne est envoyée.' }),
    ).toHaveFocus();
    expect(
      screen.getByText('Elle sera présentée sur la page de Throne une fois acceptée par un validateur.'),
    ).toBeInTheDocument();
    expect(photoProposals.proposed).toEqual([
      expect.objectContaining({
        poseId: 'pose-throne',
        altText: 'Throne vu de profil',
        credit: 'Léa Martin',
        rightsConfirmed: true,
      }),
    ]);
    expect(screen.getByRole('link', { name: 'Voir mes propositions' })).toHaveAttribute(
      'href',
      '/mes-propositions',
    );
    expect(screen.getByRole('link', { name: 'Revenir à Throne' })).toHaveAttribute(
      'href',
      '/poses/pose-throne',
    );

    await user.click(screen.getByRole('link', { name: 'Proposer une autre photo de Throne' }));

    expect(await screen.findByLabelText('Crédit')).toHaveValue('');
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('should keep the whole input when the ceiling of sendings is reached', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.proposeAnswer.set(fail({ kind: 'sending-ceiling-reached' }));
    const { user } = open({ photoProposals });
    await title();
    await fill(user);

    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tu as envoyé beaucoup de photos en peu de temps. Réessaie dans une heure.',
    );
    expect(screen.getByLabelText('Crédit')).toHaveValue('Léa Martin');
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByText(/^throne-profil\.jpg/)).toBeInTheDocument();
  });

  it('should tell the pose reached 5 photos during the input, without « Proposer la photo » any more', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.proposeAnswer.set(fail({ kind: 'pose-photo-limit-reached' }));
    const { user } = open({ photoProposals });
    await title();
    await fill(user);

    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      "Throne a atteint 5 photos pendant ta saisie : il n'est plus possible d'en proposer. Ta photo n'a pas été envoyée.",
    );
    expect(within(alert).getByRole('link', { name: 'Revenir à Throne' })).toHaveAttribute(
      'href',
      '/poses/pose-throne',
    );
    expect(screen.queryByRole('button', { name: 'Proposer la photo' })).not.toBeInTheDocument();
    expect(alert).toHaveFocus();
    // The form is replaced by the message, as on arrival: nothing left to fill in, nothing to abandon.
    expect(screen.queryByLabelText('Crédit')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Photo')).not.toBeInTheDocument();
    await user.click(within(alert).getByRole('link', { name: 'Revenir à Throne' }));
    expect(
      screen.queryByRole('group', { name: 'Abandonner cette photo ? Ta saisie sera perdue.' }),
    ).not.toBeInTheDocument();
  });

  it('should untick the rights when the session expired, keeping the texts', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.proposeAnswer.set(fail({ kind: 'unauthenticated' }));
    const { user } = open({ photoProposals });
    await title();
    await fill(user);

    await user.click(screen.getByRole('button', { name: 'Proposer la photo' }));

    expect(
      await screen.findByText(
        'Ta session a expiré. Connecte-toi de nouveau, puis choisis de nouveau la photo.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Texte alternatif (facultatif)')).toHaveValue('Throne vu de profil');
    expect(screen.getByLabelText('Crédit')).toHaveValue('Léa Martin');
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('should ask to confirm before leaving with an input, offering to go on with the proposal', async () => {
    const { user } = open();
    await title();
    await user.type(screen.getByLabelText('Crédit'), 'Léa Martin');

    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    const question = await screen.findByRole('group', {
      name: 'Abandonner cette photo ? Ta saisie sera perdue.',
    });
    expect(within(question).getByRole('button', { name: 'Continuer la proposition' })).toBeInTheDocument();
  });
});
