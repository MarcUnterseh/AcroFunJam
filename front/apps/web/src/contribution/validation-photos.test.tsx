import { fail, ok } from '@acrofunjam/core';
import { QueryClient } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  aPendingPhoto,
  aPendingProposal,
  FakeAuthGateway,
  FakeValidationGateway,
  MemoryDecisionInputStore,
  renderSite,
} from '../test/site-harness';

// Story 11: a photo proposal in the validation queue (docs/design/composants/carte-photo-proposee.md, P23, UX-65,
// UX-71).

const validator = () => {
  const gateway = new FakeAuthGateway();
  gateway.account = { email: 'bruno@example.org', capabilities: ['propose', 'validate-proposals'] };
  return gateway;
};

const openQueue = async (validation = new FakeValidationGateway(aPendingPhoto())) => {
  const decisionStore = new MemoryDecisionInputStore();
  renderSite('/propositions-a-valider', {
    gateway: validator(),
    validation,
    decisionStore,
    queryClient: new QueryClient(),
  });
  const card = await screen.findByRole('article', { name: 'Photo de Bird' });
  return { card, user: userEvent.setup(), validation, decisionStore };
};

const button = (card: HTMLElement, name: string) => within(card).getByRole('button', { name });
const report = (name: string) => screen.findByRole('heading', { level: 2, name });

describe('a photo in the validation queue', () => {
  it('should show the photo card with its contributor, its preview, its credit, its alternative text and the room left', async () => {
    const { card } = await openQueue(
      new FakeValidationGateway(aPendingProposal({ id: 'proposal-throne' }), aPendingPhoto()),
    );

    expect(within(card).getByText('alice@example.org')).toBeInTheDocument();
    const enlarge = button(card, 'Agrandir la photo proposée : Bird vue de face');
    expect(enlarge.querySelector('img')).toHaveAttribute('src', aPendingPhoto().preview.page);
    expect(within(card).getByText('Photo : Lea Martin')).toBeInTheDocument();
    expect(within(card).getByRole('definition')).toHaveTextContent('Bird vue de face');
    expect(within(card).getByText('Bird a 3 photos sur 5.')).toBeInTheDocument();
    for (const name of ['Accepter et publier', 'Ajuster avant de publier', 'Refuser'])
      expect(button(card, name)).toBeInTheDocument();
  });

  it('should say the photo will become the main photo of a pose without any', async () => {
    const { card } = await openQueue(new FakeValidationGateway(aPendingPhoto({ photoCount: 0 })));

    expect(
      within(card).getByText("Bird n'a pas encore de photo : celle-ci deviendra sa photo principale."),
    ).toBeInTheDocument();
  });

  it('should enlarge the photo under « Photo proposée de Bird », without a link to report it', async () => {
    const { card, user } = await openQueue();

    await user.click(button(card, 'Agrandir la photo proposée : Bird vue de face'));

    const dialog = screen.getByRole('dialog', { name: 'Photo proposée de Bird' });
    expect(within(dialog).getByRole('img', { name: 'Bird vue de face' })).toHaveAttribute(
      'src',
      aPendingPhoto().preview.enlarged,
    );
    expect(within(dialog).getByText('Photo : Lea Martin')).toBeInTheDocument();
    expect(within(dialog).queryByRole('link', { name: 'Signaler cette photo' })).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Fermer' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button(card, 'Agrandir la photo proposée : Bird vue de face')).toHaveFocus();
  });

  it('should accept the photo as proposed and report it is published after the other photos', async () => {
    const { card, user, validation } = await openQueue();

    await user.click(button(card, 'Accepter et publier'));

    expect(await report('La photo de Bird est publiée.')).toHaveFocus();
    expect(
      screen.getByText('Elle est présentée sur la page de Bird, après ses autres photos.'),
    ).toBeInTheDocument();
    expect(validation.acceptedPhotos).toEqual([
      { id: 'photo-proposal-bird', kind: 'pose-photo-proposal', acceptance: { adjustments: [], note: null } },
    ]);
  });

  it('should report a photo published as the main photo of a pose without any', async () => {
    const { card, user } = await openQueue(new FakeValidationGateway(aPendingPhoto({ photoCount: 0 })));

    await user.click(button(card, 'Accepter et publier'));

    expect(
      await screen.findByText('Elle devient la photo principale de Bird et sa vignette dans le catalogue.'),
    ).toBeInTheDocument();
  });

  it('should adjust the credit and remove the alternative text before publishing', async () => {
    const { card, user, validation } = await openQueue();

    await user.click(button(card, 'Ajuster avant de publier'));
    const altText = within(card).getByRole('textbox', { name: 'Texte alternatif (facultatif)' });
    expect(altText).toHaveValue('Bird vue de face');
    expect(within(card).getByText('Proposé : Bird vue de face')).toBeInTheDocument();
    await user.clear(altText);
    const credit = within(card).getByRole('textbox', { name: 'Crédit' });
    await user.clear(credit);
    await user.type(credit, 'Léa Martin');
    await user.click(button(card, 'Vérifier les ajustements'));
    expect(within(card).getByText('aucun')).toBeInTheDocument();
    await user.click(button(card, 'Publier avec ces ajustements'));

    expect(await report('La photo de Bird est publiée.')).toBeInTheDocument();
    expect(validation.acceptedPhotos[0]?.acceptance).toEqual({
      adjustments: [
        { field: 'altText', proposed: 'Bird vue de face', retained: null },
        { field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' },
      ],
      note: null,
    });
  });

  it('should give the help of the alternative text above the proposed one when adjusting', async () => {
    const { card, user } = await openQueue();

    await user.click(button(card, 'Ajuster avant de publier'));

    const help = within(card).getByText(/^Décris la pose pour qui ne voit pas la photo/);
    const proposed = within(card).getByText('Proposé : Bird vue de face');
    expect(help.compareDocumentPosition(proposed) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      within(card)
        .getByRole('textbox', { name: 'Texte alternatif (facultatif)' })
        .getAttribute('aria-describedby'),
    ).toContain(help.id);
  });

  it('should keep the room left on the pose in the summary of the adjustments', async () => {
    const { card, user } = await openQueue();
    await user.click(button(card, 'Ajuster avant de publier'));
    await user.clear(within(card).getByRole('textbox', { name: 'Crédit' }));
    await user.type(within(card).getByRole('textbox', { name: 'Crédit' }), 'Léa Martin');

    await user.click(button(card, 'Vérifier les ajustements'));

    expect(within(card).getByText('Bird a 3 photos sur 5.')).toBeInTheDocument();
  });

  it('should warn that rejecting deletes the photo, then report it is rejected', async () => {
    const { card, user, validation } = await openQueue();

    await user.click(button(card, 'Refuser'));
    const reason = within(card).getByRole('textbox', { name: 'Motif du refus' });
    expect(reason).toHaveAccessibleDescription(
      /Le contributeur verra ce motif\. La photo sera supprimée\. 500 caractères au maximum\./,
    );
    await user.type(reason, 'Une seule personne est visible.');
    await user.click(button(card, 'Confirmer le refus'));

    expect(await report('La photo de Bird est refusée.')).toBeInTheDocument();
    expect(screen.getByText('Le contributeur verra ton motif. La photo est supprimée.')).toBeInTheDocument();
    expect(validation.rejected).toEqual([
      { id: 'photo-proposal-bird', kind: 'pose-photo-proposal', reason: 'Une seule personne est visible.' },
    ]);
  });

  it('should offer only reject and manage photos when the pose has 5', async () => {
    const { card } = await openQueue(new FakeValidationGateway(aPendingPhoto({ photoCount: 5 })));

    expect(
      within(card).getByText(
        "Bird a déjà 5 photos, le maximum : pour accepter celle-ci, retire d'abord une photo de la pose. Sinon, refuse la proposition.",
      ),
    ).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Gérer les photos de Bird' })).toHaveAttribute(
      'href',
      '/poses/pose-bird#autres-photos',
    );
    expect(button(card, 'Refuser')).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Accepter et publier' })).not.toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Ajuster avant de publier' })).not.toBeInTheDocument();
  });

  it('should tell the pose reached 5 photos meanwhile, and offer to manage its photos or reject', async () => {
    const validation = new FakeValidationGateway(aPendingPhoto({ photoCount: 4 }));
    validation.photoAcceptance.set(fail({ kind: 'pose-photo-limit-reached' }));
    const { card, user } = await openQueue(validation);

    await user.click(button(card, 'Accepter et publier'));

    expect(await within(card).findByRole('alert')).toHaveTextContent(
      'Bird a atteint 5 photos entre-temps. Retire une photo de la pose, puis accepte de nouveau, ou refuse la proposition.',
    );
    expect(within(card).getByRole('link', { name: 'Gérer les photos de Bird' })).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: 'Accepter et publier' })).not.toBeInTheDocument();
  });

  it('should keep the other decisions working: an outage is told in the card', async () => {
    const validation = new FakeValidationGateway(aPendingPhoto());
    validation.photoAcceptance.set(
      fail({ kind: 'unreachable' }),
      ok({ pose: { id: 'pose-bird', name: 'Bird' }, adjusted: false }),
    );
    const { card, user } = await openQueue(validation);

    await user.click(button(card, 'Accepter et publier'));

    expect(await within(card).findByRole('alert')).toHaveTextContent(/impossible de joindre AcroFunJam/);
  });
});
