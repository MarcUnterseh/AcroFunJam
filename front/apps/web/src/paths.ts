/** Paths of the pages of the site, shared by the routes (routes.tsx) and the links that lead to them. */
export const catalogPath = '/';

/** Form « Proposer une pose » (story 3), for a signed-in person only. */
export const proposePosePath = '/proposer-une-pose';

/** Page « Propositions à valider » (story 4), for validators and administrators only. */
export const validationPath = '/propositions-a-valider';

/** Page of a published pose (story 7), for every visitor: the pose and its transitions. */
export const posePagePattern = '/poses/:id';
export const posePath = (poseId: string): string => `/poses/${encodeURIComponent(poseId)}`;

/** Form « Proposer une transition » from a published pose (story 7), for a signed-in person only. */
export const transitionProposalPagePattern = '/poses/:id/proposer-une-transition';
export const transitionProposalPath = (poseId: string): string =>
  `${posePath(poseId)}/proposer-une-transition`;

/** Form « Proposer une modification » of a published pose (story 6), for a signed-in person only. */
export const revisionPagePattern = '/poses/:id/proposer-une-modification';
export const revisionPath = (poseId: string): string =>
  `/poses/${encodeURIComponent(poseId)}/proposer-une-modification`;

/** Page « Ajouter une photo » of a published pose (story 10), for the validators and administrators only. */
export const addPhotoPagePattern = '/poses/:id/ajouter-une-photo';
export const addPhotoPath = (poseId: string): string => `${posePath(poseId)}/ajouter-une-photo`;

/** Page « Proposer une photo » of a published pose (story 11), for a signed-in person who may propose. */
export const proposePhotoPagePattern = '/poses/:id/proposer-une-photo';
export const proposePhotoPath = (poseId: string): string => `${posePath(poseId)}/proposer-une-photo`;

/**
 * Page « Ajouter une vidéo » of a published transition (story 12), for the validators and administrators only, opened from
 * a section of the page of a pose (« ?section=vers » for the transitions to it).
 */
export const addVideoPagePattern = '/poses/:id/transitions/:transitionId/ajouter-une-video';
export const addVideoPath = (
  poseId: string,
  transitionId: string,
  direction: 'from' | 'to' = 'from',
): string =>
  `${posePath(poseId)}/transitions/${encodeURIComponent(transitionId)}/ajouter-une-video${direction === 'to' ? '?section=vers' : ''}`;

/** The anchor of a transition on the page of a pose, in a section: the site comes back to it after adding a video. */
export const transitionAnchor = (direction: 'from' | 'to', transitionId: string): string =>
  `transition-${direction === 'from' ? 'depuis' : 'vers'}-${transitionId}`;

/** Page « Mes propositions » (story 5), for a signed-in person who may propose. */
export const myProposalsPath = '/mes-propositions';

/** Page « Étiquettes » (story 8): the glossary of the tags for everybody, managed by the validators and administrators. */
export const tagsPath = '/etiquettes';

/** Page « Générer un flow » (story 9), for everybody: the criteria in its address, the flow in the history. */
export const flowGeneratorPath = '/generer-un-flow';

export const signInPagePath = '/connexion';
export const registrationPagePath = '/inscription';

/** The sign-in page, coming back to `returnPath` afterwards (parameter « retour »). */
export const signInPath = (returnPath: string): string =>
  `${signInPagePath}?retour=${encodeURIComponent(returnPath)}`;

/** Page « Mentions légales », for everybody, without any call to the API. */
export const legalNoticePath = '/mentions-legales';

/** Page « Politique de confidentialité », for everybody, without any call to the API. */
export const privacyPolicyPath = '/confidentialite';
