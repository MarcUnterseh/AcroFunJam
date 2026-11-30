import { describe, expect, it } from 'vitest';
import type { AdjustmentNote } from '../../domain/contribution/adjustment-note';
import type { RejectionReason } from '../../domain/contribution/rejection-reason';
import {
  photoAdjustmentLine,
  photoDecisionReport,
  photoPlaceLabel,
  photoProposalCardLabels,
  photoProposalFailureMessage,
  photoProposalStatusLabel,
  proposePhotoLabels,
  withdrawalFailureMessage,
} from './photo-proposal-labels';

// Story 11 « Proposer des photos d'une pose » (P19, P22, P23, UX-60 to UX-71): the texts shared by the site and the
// application (ADR 0021).

describe('proposePhotoLabels', () => {
  it('should name the invitation after the pose, visible « Proposer une photo »', () => {
    expect(proposePhotoLabels.invite).toBe('Proposer une photo');
    expect(proposePhotoLabels.inviteName('Throne')).toBe('Proposer une photo de Throne');
  });

  it('should announce that a validator will check the photo', () => {
    expect(proposePhotoLabels.introduction('Throne')).toBe(
      "Un validateur vérifiera ta photo avant qu'elle soit présentée sur la page de Throne.",
    );
  });

  it('should summarise the charter of the photos in six points, each with its lead in bold', () => {
    expect(proposePhotoLabels.charterTitle).toBe("Ce qu'un validateur vérifie");
    expect(proposePhotoLabels.charter).toHaveLength(6);
    expect(proposePhotoLabels.charter[2]).toEqual({
      lead: 'Une base et un flyer.',
      rest: " Un spotter peut être là s'il ne cache pas les prises.",
    });
  });

  it('should say how AcroFunJam will use the photo, around the contact address', () => {
    expect(proposePhotoLabels.usage('Throne')).toEqual({
      before:
        "Si elle est acceptée, AcroFunJam présente la photo sur la page de Throne, avec son crédit, jusqu'à ce qu'elle soit retirée. AcroFunJam la réduit et en retire les informations cachées du fichier (lieu de la prise de vue, appareil). Pour la faire retirer, écris à ",
      after: '.',
    });
  });

  it('should thank the contributor and offer what to do next', () => {
    expect(proposePhotoLabels.successTitle('Throne')).toBe('Merci, ta photo de Throne est envoyée.');
    expect(proposePhotoLabels.successText('Throne')).toBe(
      'Elle sera présentée sur la page de Throne une fois acceptée par un validateur.',
    );
    expect(proposePhotoLabels.proposeAnother('Throne')).toBe('Proposer une autre photo de Throne');
    expect(proposePhotoLabels.backTo('Throne')).toBe('Revenir à Throne');
  });

  it('should tell, instead of the form, the 10 pending photos or the pose with 5 photos', () => {
    expect(proposePhotoLabels.pendingLimitTitle(10)).toBe(
      'Tu as déjà 10 photos en attente de validation, le maximum.',
    );
    expect(proposePhotoLabels.poseFullTitle('Bird')).toBe(
      "Bird a déjà 5 photos, le maximum : il n'est plus possible d'en proposer.",
    );
  });
});

describe('photoProposalFailureMessage', () => {
  it('should tell the pose reached 5 photos during the input', () => {
    expect(photoProposalFailureMessage('pose-photo-limit-reached', 'Throne')).toBe(
      "Throne a atteint 5 photos pendant ta saisie : il n'est plus possible d'en proposer. Ta photo n'a pas été envoyée.",
    );
  });

  it('should tell the ceiling of sendings', () => {
    expect(photoProposalFailureMessage('sending-ceiling-reached', 'Throne')).toBe(
      'Tu as envoyé beaucoup de photos en peu de temps. Réessaie dans une heure.',
    );
  });

  it('should leave the failures common to every photo to the texts of the photos', () => {
    expect(photoProposalFailureMessage('unreachable', 'Throne')).toBeNull();
  });
});

describe('photoPlaceLabel', () => {
  it('should say the photo becomes the main photo when the pose has none', () => {
    expect(photoPlaceLabel('Bird', 0)).toBe(
      "Bird n'a pas encore de photo : celle-ci deviendra sa photo principale.",
    );
  });

  it('should say « Bird a 3 photos sur 5. » when it has 3', () => {
    expect(photoPlaceLabel('Bird', 3)).toBe('Bird a 3 photos sur 5.');
    expect(photoPlaceLabel('Bird', 1)).toBe('Bird a 1 photo sur 5.');
  });

  it('should tell to remove a photo first when it has 5', () => {
    expect(photoPlaceLabel('Bird', 5)).toBe(
      "Bird a déjà 5 photos, le maximum : pour accepter celle-ci, retire d'abord une photo de la pose. Sinon, refuse la proposition.",
    );
  });
});

describe('photoProposalStatusLabel', () => {
  const decidedAt = new Date('2026-12-04T10:00:00Z');
  const status = (proposal: Parameters<typeof photoProposalStatusLabel>[0]) => {
    const label = photoProposalStatusLabel(proposal, 'Throne');
    return { text: label.text, consequences: label.consequences };
  };

  it('should tell what becomes of the photo when pending', () => {
    expect(status({ status: { kind: 'pending' }, removedFromPose: false })).toEqual({
      text: 'En attente de validation',
      consequences: ['Elle sera présentée sur la page de Throne une fois acceptée.'],
    });
  });

  it('should tell it is presented once accepted, with or without adjustments, or published directly', () => {
    for (const accepted of [
      { kind: 'accepted' as const, decidedAt },
      {
        kind: 'accepted-with-adjustments' as const,
        decidedAt,
        adjustments: [{ field: 'credit' as const, proposed: 'Lea Martin', retained: 'Léa Martin' }],
        message: null as AdjustmentNote | null,
      },
      { kind: 'published-directly' as const },
    ])
      expect(status({ status: accepted, removedFromPose: false }).consequences).toEqual([
        'Elle est présentée sur la page de Throne.',
      ]);
  });

  it('should tell it was removed from the pose since', () => {
    expect(status({ status: { kind: 'accepted', decidedAt }, removedFromPose: true }).consequences).toEqual([
      'Elle a été retirée de la page de Throne depuis.',
    ]);
  });

  it('should tell it is not presented, and deleted, when rejected', () => {
    expect(
      status({
        status: { kind: 'rejected', decidedAt, reason: 'Une seule personne est visible.' as RejectionReason },
        removedFromPose: false,
      }),
    ).toEqual({
      text: 'Refusée le ',
      consequences: [
        "Elle n'est pas présentée sur la page de Throne.",
        'La photo a été supprimée après le refus.',
      ],
    });
  });
});

describe('photoProposalCardLabels', () => {
  it('should title the card and the enlargement after the pose', () => {
    expect(photoProposalCardLabels.title('Bird')).toBe('Photo de Bird');
    expect(photoProposalCardLabels.viewerTitle('Bird')).toBe('Photo proposée de Bird');
    expect(photoProposalCardLabels.enlarge('Bird vue de face', 'Bird')).toBe(
      'Agrandir la photo proposée : Bird vue de face',
    );
    expect(photoProposalCardLabels.enlarge(null, 'Bird')).toBe('Agrandir la photo proposée de Bird');
  });

  it('should warn that rejecting deletes the photo', () => {
    expect(photoProposalCardLabels.reasonHelp).toBe(
      'Le contributeur verra ce motif. La photo sera supprimée. 500 caractères au maximum.',
    );
  });

  it('should tell the pose reached 5 photos meanwhile', () => {
    expect(photoProposalCardLabels.limitReachedMeanwhile('Bird')).toBe(
      'Bird a atteint 5 photos entre-temps. Retire une photo de la pose, puis accepte de nouveau, ou refuse la proposition.',
    );
  });

  it('should remind the proposed texts in the adjustment zone', () => {
    expect(photoProposalCardLabels.proposedAltText('Bird vue de face')).toBe('Proposé : Bird vue de face');
    expect(photoProposalCardLabels.proposedAltText(null)).toBe('Proposé : aucun');
  });

  it('should present an adjustment, a removed alternative text as « aucun »', () => {
    expect(
      photoAdjustmentLine({ field: 'altText', proposed: 'Photo de Folded Leaf', retained: null }),
    ).toEqual({
      label: 'Texte alternatif',
      proposed: 'Photo de Folded Leaf',
      retained: 'aucun',
    });
    expect(photoAdjustmentLine({ field: 'credit', proposed: 'Lea Martin', retained: 'Léa Martin' })).toEqual({
      label: 'Crédit',
      proposed: 'Lea Martin',
      retained: 'Léa Martin',
    });
  });

  it('should name the withdrawal after the pose, and its confirmation', () => {
    expect(photoProposalCardLabels.withdrawName('Throne')).toBe('Retirer ma proposition de photo de Throne');
    expect(photoProposalCardLabels.withdrawQuestion('Throne')).toBe(
      'Retirer ta proposition de photo de Throne ?',
    );
    expect(photoProposalCardLabels.withdrawn('Throne')).toBe(
      'Ta proposition de photo de Throne est retirée.',
    );
  });
});

describe('withdrawalFailureMessage', () => {
  it('should tell the proposal was decided meanwhile, or AcroFunJam unreachable', () => {
    expect(withdrawalFailureMessage('already-decided')).toBe(
      'Cette proposition a déjà été traitée : elle ne peut plus être retirée.',
    );
    expect(withdrawalFailureMessage('unreachable')).toBe(
      "Ta proposition n'a pas pu être retirée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie.",
    );
  });
});

describe('photoDecisionReport', () => {
  it('should report the photo is published after the other photos of the pose', () => {
    expect(photoDecisionReport({ decision: 'accepted', pose: 'Bird', photoCount: 2 })).toEqual({
      title: 'La photo de Bird est publiée.',
      text: 'Elle est présentée sur la page de Bird, après ses autres photos.',
    });
  });

  it('should report the photo becomes the main photo of a pose without any', () => {
    expect(photoDecisionReport({ decision: 'accepted', pose: 'Bird', photoCount: 0 }).text).toBe(
      'Elle devient la photo principale de Bird et sa vignette dans le catalogue.',
    );
  });

  it('should report the photo is deleted when rejected', () => {
    expect(photoDecisionReport({ decision: 'rejected', pose: 'Bird' })).toEqual({
      title: 'La photo de Bird est refusée.',
      text: 'Le contributeur verra ton motif. La photo est supprimée.',
    });
  });
});
