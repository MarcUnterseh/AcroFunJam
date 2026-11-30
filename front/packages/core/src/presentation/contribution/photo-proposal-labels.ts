import type { MyProposalStatus } from '../../domain/contribution/my-pose-proposal';
import { maxPendingPhotoProposals, type PhotoAdjustment } from '../../domain/contribution/photo-proposal';
import { validatorTextPolicy } from '../../domain/contribution/proposal-text';
import { maxPhotosPerPose } from '../../domain/shared-kernel/photo';
import { myProposalStatusLabel, type MyProposalStatusLabel } from './my-proposals-labels';

// Story 11 « Proposer des photos d'une pose » (P19, P22, P23, UX-60 to UX-71, docs/design/ecrans/11-proposer-une-photo.md):
// the texts of the photo proposals, shared by the site and the application (ADR 0021). The fields of the form are those
// of « Ajouter une photo » (presentation/catalog/photo-labels.ts). Never « image », « média », « supprimer ma photo ».

/** A point of the charter of the photos: its lead, in bold, then the rest of the sentence. */
export type CharterPoint = { readonly lead: string; readonly rest: string };

/** A sentence around the contact address, which the apps write as a link. */
export type AroundAddress = { readonly before: string; readonly after: string };

export const proposePhotoLabels = {
  /** The third link of the actions « Proposer… » of the page of a pose (UX-60); its accessible name names the pose. */
  invite: 'Proposer une photo',
  inviteName: (pose: string) => `Proposer une photo de ${pose}`,
  pageTitle: (pose: string) => `Proposer une photo de ${pose}`,
  signInContext: 'Connecte-toi pour proposer une photo.',
  introduction: (pose: string) =>
    `Un validateur vérifiera ta photo avant qu'elle soit présentée sur la page de ${pose}.`,
  /** UX-62: the charter of the photos, folded, before the field « Photo » (text of the acroyoga-expert, AY-8 to AY-15). */
  charterTitle: "Ce qu'un validateur vérifie",
  charter: [
    {
      lead: 'La bonne pose, tenue',
      rest: " : ni l'entrée ni la sortie. Une variante se propose sur la page de sa propre pose.",
    },
    {
      lead: 'La base et le flyer en entier',
      rest: ', avec les prises et le sol bien visibles, sur une photo nette (de profil si possible).',
    },
    { lead: 'Une base et un flyer.', rest: " Un spotter peut être là s'il ne cache pas les prises." },
    {
      lead: "Personne d'autre de reconnaissable",
      rest: ", et aucune personne mineure reconnaissable. Recadre ta photo avant de l'envoyer.",
    },
    {
      lead: 'Une pratique sûre',
      rest: ' : un sol adapté, pas de mise en scène risquée, des vêtements qui ne découvrent rien, même tête en bas.',
    },
    {
      lead: "Tout le monde est d'accord",
      rest: " : la base, le flyer et l'auteur de la photo. Une photo de festival ou trouvée en ligne n'est pas libre pour autant.",
    },
  ] satisfies readonly CharterPoint[],
  /** Q329: what AcroFunJam does with the photo, read before ticking the box of the rights (the address is a link). */
  usage: (pose: string): AroundAddress => ({
    before: `Si elle est acceptée, AcroFunJam présente la photo sur la page de ${pose}, avec son crédit, jusqu'à ce qu'elle soit retirée. AcroFunJam la réduit et en retire les informations cachées du fichier (lieu de la prise de vue, appareil). Pour la faire retirer, écris à `,
    after: '.',
  }),
  submit: 'Proposer la photo',
  continueProposing: 'Continuer la proposition',
  // Confirmation (UX-63).
  successTitle: (pose: string) => `Merci, ta photo de ${pose} est envoyée.`,
  successText: (pose: string) =>
    `Elle sera présentée sur la page de ${pose} une fois acceptée par un validateur.`,
  seeMyProposals: 'Voir mes propositions',
  proposeAnother: (pose: string) => `Proposer une autre photo de ${pose}`,
  backTo: (pose: string) => `Revenir à ${pose}`,
  // Blocks instead of the form (UX-61).
  pendingLimitTitle: (max: number) => `Tu as déjà ${max} photos en attente de validation, le maximum.`,
  pendingLimitText:
    "Attends qu'un validateur en traite une, ou retire l'une d'elles depuis tes propositions.",
  poseFullTitle: (pose: string) =>
    `${pose} a déjà ${maxPhotosPerPose} photos, le maximum : il n'est plus possible d'en proposer.`,
  /** While the page asks AcroFunJam whether the photo can be proposed. */
  checking: 'Vérification…',
} as const;

/** The failures of a sending told by the photo proposals; the others are those of every photo (photo-labels.ts). */
export const photoProposalFailureMessage = (kind: string, pose: string): string | null => {
  switch (kind) {
    case 'pose-photo-limit-reached':
      return `${pose} a atteint ${maxPhotosPerPose} photos pendant ta saisie : il n'est plus possible d'en proposer. Ta photo n'a pas été envoyée.`;
    case 'pending-limit-reached':
      return `${proposePhotoLabels.pendingLimitTitle(maxPendingPhotoProposals)} ${proposePhotoLabels.pendingLimitText}`;
    case 'sending-ceiling-reached':
      return 'Tu as envoyé beaucoup de photos en peu de temps. Réessaie dans une heure.';
    default:
      return null;
  }
};

/** The room left on the pose, in the card of the queue (P23); at 5 photos, the text that replaces the acceptance. */
export const photoPlaceLabel = (pose: string, photoCount: number): string => {
  if (photoCount === 0) return `${pose} n'a pas encore de photo : celle-ci deviendra sa photo principale.`;
  if (photoCount < maxPhotosPerPose)
    return `${pose} a ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'} sur ${maxPhotosPerPose}.`;
  return `${pose} a déjà ${maxPhotosPerPose} photos, le maximum : pour accepter celle-ci, retire d'abord une photo de la pose. Sinon, refuse la proposition.`;
};

/**
 * The status of a photo proposal for its contributor (P19): the words of every proposal, and what becomes of the photo on
 * the page of its pose; a rejected photo is said deleted too (Q319).
 */
export const photoProposalStatusLabel = (
  proposal: { readonly status: MyProposalStatus<PhotoAdjustment>; readonly removedFromPose: boolean },
  pose: string,
): MyProposalStatusLabel & { readonly consequences: readonly string[] } => {
  const label = myProposalStatusLabel(proposal.status);
  const presented = proposal.removedFromPose
    ? `Elle a été retirée de la page de ${pose} depuis.`
    : `Elle est présentée sur la page de ${pose}.`;
  const consequences = ((): string[] => {
    switch (proposal.status.kind) {
      case 'pending':
        return [`Elle sera présentée sur la page de ${pose} une fois acceptée.`];
      case 'accepted':
      case 'accepted-with-adjustments':
      case 'published-directly':
        return [presented];
      case 'rejected':
        return [
          `Elle n'est pas présentée sur la page de ${pose}.`,
          'La photo a été supprimée après le refus.',
        ];
      case 'unknown':
        return [];
    }
  })();
  return { ...label, consequence: consequences[0] ?? null, consequences };
};

/** The card « Photo de Bird », in the validation queue and in « Mes propositions » (carte-photo-proposee.md). */
export const photoProposalCardLabels = {
  title: (pose: string) => `Photo de ${pose}`,
  viewerTitle: (pose: string) => `Photo proposée de ${pose}`,
  enlarge: (altText: string | null, pose: string) =>
    altText ? `Agrandir la photo proposée : ${altText}` : `Agrandir la photo proposée de ${pose}`,
  /** The alternative text of a preview without one, in « Mes propositions ». */
  previewAlt: (pose: string) => `Photo proposée de ${pose}`,
  altText: 'Texte alternatif',
  noAltText: 'Aucun',
  credit: 'Crédit',
  reasonHelp: `Le contributeur verra ce motif. La photo sera supprimée. ${validatorTextPolicy.maxLength} caractères au maximum.`,
  manage: (pose: string) => `Gérer les photos de ${pose}`,
  limitReachedMeanwhile: (pose: string) =>
    `${pose} a atteint ${maxPhotosPerPose} photos entre-temps. Retire une photo de la pose, puis accepte de nouveau, ou refuse la proposition.`,
  altTextField: 'Texte alternatif (facultatif)',
  creditField: 'Crédit',
  proposedAltText: (altText: string | null) => `Proposé : ${altText ?? 'aucun'}`,
  proposedCredit: (credit: string) => `Proposé : ${credit}`,
  // « Mes propositions » (P19, UX-64).
  seePose: (pose: string) => `Voir la page de ${pose}`,
  contact: (pose: string): AroundAddress => ({
    before: `Pour la faire retirer de la page de ${pose}, écris à `,
    after: '.',
  }),
  // Withdrawal (P18, UX-69).
  withdraw: 'Retirer ma proposition',
  withdrawName: (pose: string) => `Retirer ma proposition de photo de ${pose}`,
  withdrawQuestion: (pose: string) => `Retirer ta proposition de photo de ${pose} ?`,
  withdrawText: 'La photo sera supprimée et ne sera plus proposée aux validateurs.',
  keep: 'Garder ma proposition',
  withdrawing: 'Retrait…',
  withdrawn: (pose: string) => `Ta proposition de photo de ${pose} est retirée.`,
} as const;

/** An adjustment of a photo, as the summary « proposé → retenu » presents it: a removed text is « aucun ». */
export const photoAdjustmentLine = (
  adjustment: PhotoAdjustment,
): { readonly label: string; readonly proposed: string; readonly retained: string } => ({
  label: adjustment.field === 'altText' ? photoProposalCardLabels.altText : photoProposalCardLabels.credit,
  proposed: adjustment.proposed ?? 'aucun',
  retained: adjustment.retained ?? 'aucun',
});

/** Why a photo proposal was not withdrawn, told in its card. */
export const withdrawalFailureMessage = (kind: string): string => {
  switch (kind) {
    case 'already-decided':
    case 'not-found':
      return 'Cette proposition a déjà été traitée : elle ne peut plus être retirée.';
    case 'session-expired':
      return 'Ta session a expiré. Connecte-toi de nouveau, puis retire ta proposition.';
    case 'outdated':
      return "Ta proposition n'a pas pu être retirée : le site doit être mis à jour. Recharge la page, puis réessaie.";
    default:
      return "Ta proposition n'a pas pu être retirée : impossible de joindre AcroFunJam. Vérifie ta connexion Internet, puis réessaie.";
  }
};

/** A decision on a photo recorded by the API, as the report that replaces its card presents it (UX-71). */
export type RecordedPhotoDecision = { readonly proposal: 'pose-photo-proposal' } & (
  | { readonly decision: 'accepted'; readonly pose: string; readonly photoCount: number }
  | { readonly decision: 'rejected'; readonly pose: string }
);

export const photoDecisionReport = (
  recorded:
    | { readonly decision: 'accepted'; readonly pose: string; readonly photoCount: number }
    | { readonly decision: 'rejected'; readonly pose: string },
): { readonly title: string; readonly text: string } =>
  recorded.decision === 'accepted'
    ? {
        title: `La photo de ${recorded.pose} est publiée.`,
        text:
          recorded.photoCount === 0
            ? `Elle devient la photo principale de ${recorded.pose} et sa vignette dans le catalogue.`
            : `Elle est présentée sur la page de ${recorded.pose}, après ses autres photos.`,
      }
    : {
        title: `La photo de ${recorded.pose} est refusée.`,
        text: 'Le contributeur verra ton motif. La photo est supprimée.',
      };
