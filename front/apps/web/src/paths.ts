import type { RepertoireView } from '@acrofunjam/core';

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

/**
 * Story 15b, D5 (ADR 0044): a transition has no page of its own; its link leads to it in the section « Transitions depuis »
 * of the page of its start pose, which gives it the focus.
 */
export const transitionOnPosePagePath = (transition: {
  readonly id: string;
  readonly fromPose: { readonly id: string };
}): string => `${posePath(transition.fromPose.id)}#${transitionAnchor('from', transition.id)}`;

/** Page « Ce que je sais faire » (story 15b, Q372), for a signed-in person; « /repertoire » is the API's. */
export const myRepertoirePath = '/je-sais-faire';

/** What the address of « Ce que je sais faire » keeps (R13, Q371): the view and the search. */
export type MyRepertoireAddress = { readonly view: RepertoireView; readonly search: string };

const knownOnlyInAddress = 'je-sais-faire';

/** The query of the address of the page for this view and this search; the default view and an empty search are left out. */
export const myRepertoireSearchParams = ({ view, search }: MyRepertoireAddress): URLSearchParams => {
  const query = new URLSearchParams();
  if (view === 'known-only') query.set('vue', knownOnlyInAddress);
  if (search !== '') query.set('recherche', search);
  return query;
};

/** The address of the page for this view and this search. */
export const myRepertoireAddress = (address: MyRepertoireAddress): string => {
  const text = myRepertoireSearchParams(address).toString();
  return text ? `${myRepertoirePath}?${text}` : myRepertoirePath;
};

/** The view and the search an address names: the whole catalog and no search by default, or when unknown. */
export const readMyRepertoireAddress = (query: URLSearchParams): MyRepertoireAddress => ({
  view: query.get('vue') === knownOnlyInAddress ? 'known-only' : 'whole-catalog',
  search: query.get('recherche') ?? '',
});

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
