import { fail, ok, type MyProposal, type RejectionReason } from '@acrofunjam/core';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  aMyPhoto,
  aMyProposal,
  FakeAuthGateway,
  FakeContributionGateway,
  FakePhotoProposals,
  renderSite,
} from '../test/site-harness';

// Story 11: a photo of the requester in « Mes propositions » (docs/design/composants/carte-photo-proposee.md, P18, P19,
// UX-64, UX-69).

const openMyProposals = (
  proposals: MyProposal[],
  { photoProposals = new FakePhotoProposals(), contribution = new FakeContributionGateway() } = {},
) => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'alice@example.org' };
  contribution.myProposals.set(ok(proposals));
  const site = renderSite('/mes-propositions', { gateway, contribution, photoProposals });
  return { ...site, photoProposals, contribution, user: userEvent.setup() };
};

const card = (name = 'Photo de Throne') => screen.findByRole('article', { name });
const decidedAt = new Date('2026-12-04T10:00:00Z');

describe('a photo in « Mes propositions »', () => {
  it('should show a pending photo with its status, its consequence, its preview, its credit and its alternative text', async () => {
    openMyProposals([aMyPhoto(), aMyProposal()]);

    const photo = await card();
    expect(within(photo).getByText('Proposée le')).toBeInTheDocument();
    expect(within(photo).getByText('En attente de validation', { exact: false })).toBeInTheDocument();
    expect(
      within(photo).getByText('Elle sera présentée sur la page de Throne une fois acceptée.'),
    ).toBeInTheDocument();
    const preview = within(photo).getByRole('img', { name: 'Throne vu de profil' });
    expect(preview).toHaveAttribute('src', aMyPhoto().preview!.page);
    expect(within(photo).queryByRole('button', { name: /^Agrandir/ })).not.toBeInTheDocument();
    expect(within(photo).getByText('Photo : Léa Martin')).toBeInTheDocument();
    expect(within(photo).getByRole('term')).toHaveTextContent('Texte alternatif');
    expect(within(photo).getByRole('definition')).toHaveTextContent('Throne vu de profil');
    expect(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    ).toBeInTheDocument();
  });

  it('should show « Aucun » for a photo without alternative text', async () => {
    openMyProposals([aMyPhoto({ photo: { ...aMyPhoto().photo, altText: null } })]);

    expect(within(await card()).getByRole('definition')).toHaveTextContent('Aucun');
  });

  it('should show an accepted photo with a link to its pose and how to have it removed, without withdrawal', async () => {
    openMyProposals([aMyPhoto({ status: { kind: 'accepted', decidedAt } })]);

    const photo = await card();
    expect(within(photo).getByText('Elle est présentée sur la page de Throne.')).toBeInTheDocument();
    expect(within(photo).getByRole('link', { name: 'Voir la page de Throne' })).toHaveAttribute(
      'href',
      '/poses/pose-throne',
    );
    const contact = within(photo).getByText(/^Pour la faire retirer de la page de Throne, écris à/);
    expect(within(contact).getByRole('link', { name: 'contact@acrofunjam.fr' })).toHaveAttribute(
      'href',
      'mailto:contact@acrofunjam.fr',
    );
    expect(within(photo).queryByRole('button', { name: /^Retirer ma proposition/ })).not.toBeInTheDocument();
  });

  it('should list the adjustments of an accepted photo, a removed alternative text as « aucun »', async () => {
    openMyProposals([
      aMyPhoto({
        status: {
          kind: 'accepted-with-adjustments',
          decidedAt,
          adjustments: [
            { field: 'altText', proposed: 'Photo de Throne', retained: null },
            { field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' },
          ],
          message: null,
        },
      }),
    ]);

    const photo = await card();
    expect(within(photo).getByText('Ajustements apportés')).toBeInTheDocument();
    expect(within(photo).getByText('Lea Martin')).toBeInTheDocument();
    expect(within(photo).getByText('aucun')).toBeInTheDocument();
  });

  it('should say an accepted photo was removed from the pose since, without preview nor link', async () => {
    openMyProposals([
      aMyPhoto({ status: { kind: 'accepted', decidedAt }, preview: null, removedFromPose: true }),
    ]);

    const photo = await card();
    expect(within(photo).getByText('Elle a été retirée de la page de Throne depuis.')).toBeInTheDocument();
    expect(within(photo).queryByRole('img')).not.toBeInTheDocument();
    expect(within(photo).queryByRole('link', { name: 'Voir la page de Throne' })).not.toBeInTheDocument();
  });

  it('should show a rejected photo without preview, with its reason, and say it was deleted', async () => {
    openMyProposals([
      aMyPhoto({
        status: { kind: 'rejected', decidedAt, reason: 'Une seule personne est visible.' as RejectionReason },
        preview: null,
      }),
    ]);

    const photo = await card();
    expect(within(photo).getByText("Elle n'est pas présentée sur la page de Throne.")).toBeInTheDocument();
    expect(within(photo).getByText('La photo a été supprimée après le refus.')).toBeInTheDocument();
    expect(within(photo).getByText('Une seule personne est visible.')).toBeInTheDocument();
    expect(within(photo).queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('withdrawing a photo from « Mes propositions »', () => {
  it('should ask to confirm, saying the photo will be deleted', async () => {
    const { user } = openMyProposals([aMyPhoto()]);
    const photo = await card();

    await user.click(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    );

    const zone = within(photo).getByRole('group', { name: 'Retirer ta proposition de photo de Throne ?' });
    expect(
      within(zone).getByText('La photo sera supprimée et ne sera plus proposée aux validateurs.'),
    ).toBeInTheDocument();
    expect(within(zone).getByRole('button', { name: 'Garder ma proposition' })).toBeInTheDocument();
    expect(screen.getByText('Retirer ta proposition de photo de Throne ?')).toHaveFocus();
  });

  it('should replace the withdrawn card with a report', async () => {
    const { user, photoProposals } = openMyProposals([aMyPhoto()]);
    const photo = await card();
    await user.click(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    );

    await user.click(within(photo).getByRole('button', { name: 'Retirer ma proposition' }));

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Ta proposition de photo de Throne est retirée.',
      }),
    ).toHaveFocus();
    expect(screen.queryByRole('article', { name: 'Photo de Throne' })).not.toBeInTheDocument();
    expect(photoProposals.withdrawn).toEqual(['photo-proposal-throne']);
  });

  it('should count the proposals left once one is withdrawn', async () => {
    const { user } = openMyProposals([
      aMyPhoto(),
      aMyPhoto({ id: 'photo-proposal-bird', pose: { id: 'pose-bird', name: 'Bird' } }),
    ]);
    expect(
      await screen.findByText('2 propositions, de la plus récente à la plus ancienne'),
    ).toBeInTheDocument();
    const photo = await card();
    await user.click(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    );

    await user.click(within(photo).getByRole('button', { name: 'Retirer ma proposition' }));

    expect(
      await screen.findByText('1 proposition, de la plus récente à la plus ancienne'),
    ).toBeInTheDocument();
  });

  it('should keep the proposal when asked', async () => {
    const { user } = openMyProposals([aMyPhoto()]);
    const photo = await card();
    await user.click(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    );

    await user.click(within(photo).getByRole('button', { name: 'Garder ma proposition' }));

    expect(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    ).toHaveFocus();
  });

  it('should tell an outage in the confirmation, which stays open', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.withdrawal.set(fail({ kind: 'unreachable' }));
    const { user } = openMyProposals([aMyPhoto()], { photoProposals });
    const photo = await card();
    await user.click(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    );

    await user.click(within(photo).getByRole('button', { name: 'Retirer ma proposition' }));

    expect(await within(photo).findByRole('alert')).toHaveTextContent(
      "Ta proposition n'a pas pu être retirée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie.",
    );
    expect(within(photo).getByRole('button', { name: 'Garder ma proposition' })).toBeInTheDocument();
  });

  it('should tell a proposal decided meanwhile, and present its new status', async () => {
    const photoProposals = new FakePhotoProposals();
    photoProposals.withdrawal.set(fail({ kind: 'already-decided' }));
    const contribution = new FakeContributionGateway();
    const { user } = openMyProposals([aMyPhoto()], { photoProposals, contribution });
    const photo = await card();
    await user.click(
      within(photo).getByRole('button', { name: 'Retirer ma proposition de photo de Throne' }),
    );
    contribution.myProposals.set(ok([aMyPhoto({ status: { kind: 'accepted', decidedAt } })]));

    await user.click(within(photo).getByRole('button', { name: 'Retirer ma proposition' }));

    const notice = await screen.findByRole('alert');
    expect(notice).toHaveTextContent(
      'Cette proposition a déjà été traitée : elle ne peut plus être retirée.',
    );
    await waitFor(() => expect(notice).toHaveFocus());
    await waitFor(() =>
      expect(screen.getByText('Elle est présentée sur la page de Throne.')).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: /^Retirer ma proposition/ })).not.toBeInTheDocument();
  });
});
