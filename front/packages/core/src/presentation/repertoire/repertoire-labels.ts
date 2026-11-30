import type { PracticeRole, RepertoirePose } from '../../domain/repertoire/repertoire';

// Story 15 « Déclarer ce que je maîtrise »: on screen, « Je sais faire », never « Je maîtrise » nor « valider »
// (décision 1); no definition near the boxes (décision 2). A narrow no-break space (U+202F) before « : » and « ? ».

/** The narrow no-break space before « : » and « ? ». */
const thin = ' ';

export const repertoireLabels = {
  legend: 'Je sais faire',
  roles: { base: 'en base', flyer: 'en flyer' } satisfies Record<PracticeRole, string>,
  /** Once, under the legend of the block of the pose (UX-77, décision C du 2026-11-30). */
  help: 'Enregistré dès que tu coches.',
  /** Once per page of a pose, for a visitor (M10, décision 4). */
  invitation: 'Connecte-toi pour noter les poses et les transitions que tu sais faire.',
  signIn: 'Se connecter',
  /** M16: in place of the block of the pose. */
  loadingFailed: 'Impossible de charger ce que tu sais faire. Vérifie ta connexion Internet, puis réessaie.',
  retry: 'Réessayer',
  retrying: 'Nouvelle tentative…',
} as const;

/** The element of a box, as the labels name it: a pose, or a transition by its name or its poses. */
export type MasteryItemWording =
  | { readonly kind: 'pose'; readonly name: string }
  | {
      readonly kind: 'transition';
      readonly name: string | null;
      readonly fromPose: Pick<RepertoirePose, 'name'>;
      readonly toPose: Pick<RepertoirePose, 'name'>;
    };

/** « Bird », « la transition de Throne vers Bird », « la transition Ninja Star ». */
export const masteryItemName = (item: MasteryItemWording): string => {
  if (item.kind === 'pose') return item.name;
  return item.name
    ? `la transition ${item.name}`
    : `la transition de ${item.fromPose.name} vers ${item.toPose.name}`;
};

/** The hidden beginning of the label of a box (UX-75): « Je sais faire Bird ». */
export const masteryCheckboxPrefix = (itemName: string): string => `${repertoireLabels.legend} ${itemName}`;

/** The accessible name of a box (UX-75): « Je sais faire Bird en base ». */
export const masteryCheckboxName = (itemName: string, role: PracticeRole): string =>
  `${masteryCheckboxPrefix(itemName)} ${repertoireLabels.roles[role]}`;

/** M14: the marker of a card of the catalog, nothing when the pose is not mastered. */
export const masteryMarker = (roles: readonly PracticeRole[]): string | null => {
  if (roles.length === 0) return null;
  return `Tu sais la faire ${roles.map((role) => repertoireLabels.roles[role]).join(' et ')}`;
};

/**
 * Why a mastery was not recorded, told under its block (the errors of the use cases, read here without depending on
 * them). An expired session is told by the banner of the site instead (masteryNotRecorded).
 */
export type MasteryFailure = { readonly kind: 'unreachable' | 'not-found' | 'outdated' };

const reasonOf = (item: MasteryItemWording, error: MasteryFailure): string => {
  switch (error.kind) {
    case 'unreachable':
      return 'AcroFunJam est injoignable. Vérifie ta connexion Internet, puis réessaie.';
    case 'not-found':
      return `cette ${item.kind === 'pose' ? 'pose' : 'transition'} n'est plus dans le catalogue. Recharge la page pour le voir à jour.`;
    case 'outdated':
      return 'le site a été mis à jour. Recharge la page, puis réessaie.';
  }
};

/** A box as the messages name it: « Bird en base », « la transition de Throne vers Bird en flyer ». */
export const masteryChoice = (itemName: string, role: PracticeRole): string =>
  `${itemName} ${repertoireLabels.roles[role]}`;

/**
 * M11 (UX-78): what was not recorded, the element and the role named, then why. `declared`: the person checked the box
 * (true) or unchecked it (false).
 */
export const masteryFailureMessage = (
  item: MasteryItemWording,
  role: PracticeRole,
  declared: boolean,
  error: MasteryFailure,
): string => {
  const what = masteryChoice(masteryItemName(item), role);
  const sentence = declared
    ? `Impossible d'enregistrer que tu sais faire ${what}`
    : `Impossible de retirer ${what} de ce que tu sais faire`;
  return `${sentence}${thin}: ${reasonOf(item, error)}`;
};

/**
 * M11, décision A du 2026-11-30: in the banner of an expired session (« Ta session a expiré : … »), the choices not
 * recorded (masteryChoice), without any agreement to make with the element.
 */
export const masteryNotRecorded = (choices: readonly string[]): string => {
  const listed =
    choices.length > 1 ? `${choices.slice(0, -1).join(', ')} et ${choices.at(-1)}` : (choices[0] ?? '');
  return choices.length > 1
    ? `tes choix pour ${listed} n'ont pas été enregistrés`
    : `ton choix pour ${listed} n'a pas été enregistré`;
};

/** M15: the question of the suggestion, under the block of the transition just checked. */
export const poseSuggestionQuestion = (role: PracticeRole): string =>
  `Et ses poses, tu sais les faire ${repertoireLabels.roles[role]}${thin}?`;

/** M15: the button checking the poses not yet checked in the role. */
export const poseSuggestionButton = (
  poses: readonly Pick<RepertoirePose, 'name'>[],
  role: PracticeRole,
): string => `Cocher aussi ${poses.map((pose) => pose.name).join(' et ')} ${repertoireLabels.roles[role]}`;

/** M15: told (polite) once the poses are checked from the suggestion: « Throne et Bird cochées en base ». */
export const posesCheckedAnnouncement = (
  poses: readonly Pick<RepertoirePose, 'name'>[],
  role: PracticeRole,
): string =>
  `${poses.map((pose) => pose.name).join(' et ')} ${poses.length > 1 ? 'cochées' : 'cochée'} ${repertoireLabels.roles[role]}`;
