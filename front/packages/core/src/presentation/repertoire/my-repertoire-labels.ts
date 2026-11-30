import type { MasteryCount } from '../../domain/repertoire/mastery-counts';
import type { PracticeRole, RepertoirePose } from '../../domain/repertoire/repertoire';
import type { RepertoireView } from '../../domain/repertoire/repertoire-checklist';
import { repertoireLabels } from './repertoire-labels';

// Story 15b « Mon répertoire »: the page « Ce que je sais faire » (decouverte.md, R1 to R13, UX-86 to UX-112). On screen,
// « Je sais faire », never « maîtriser » nor « valider ». A narrow no-break space (U+202F) before « : » and inside « ».

const thin = ' ';
const quoted = (search: string) => `«${thin}${search.trim()}${thin}»`;

export const myRepertoireLabels = {
  title: 'Ce que je sais faire',
  documentTitle: 'Ce que je sais faire – AcroFunJam',
  /** The link of the header (UX-87): the long label from 64em, the short one below; its name is always the long one. */
  headerLink: 'Ce que je sais faire',
  headerLinkShort: 'Je sais faire',
  /** D8: in the block « Je sais faire » of the page of a pose. */
  allKnownLink: 'Tout ce que je sais faire',
  help: 'Coche ce que tu sais faire, en base et en flyer. Enregistré dès que tu coches.',
  search: 'Rechercher une pose ou une transition',
  clearSearch: 'Effacer la recherche',
  viewsLegend: 'Afficher',
  views: {
    'whole-catalog': 'Tout le catalogue',
    'known-only': 'Seulement ce que je sais faire',
  } satisfies Record<RepertoireView, string>,
  skipToTransitions: 'Aller aux transitions',
  backToSearch: 'Revenir à la recherche',
  posesTitle: 'Poses',
  transitionsTitle: 'Transitions',
  /** UX-105: the known-only view of an empty repertoire. */
  nothingKnown: "Tu n'as encore coché aucune pose ni aucune transition.",
  showWholeCatalog: 'Voir tout le catalogue',
  /** D4, UX-106. */
  searchWholeCatalog: 'Chercher dans tout le catalogue',
  /** UX-108: after about a second of loading. */
  loading: 'Chargement de ce que tu sais faire…',
  /** D6: the catalog first when both readings fail. */
  catalogLoadingFailed: 'Impossible de charger le catalogue. Vérifie ta connexion Internet, puis réessaie.',
  repertoireLoadingFailed: repertoireLabels.loadingFailed,
  retry: repertoireLabels.retry,
  retrying: repertoireLabels.retrying,
  /** Q369: the line of context of the sign-in page, and the invitation of an expired session (D7). */
  signInContext: repertoireLabels.invitation,
  signIn: repertoireLabels.signIn,
} as const;

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

/** « 1 pose et 2 transitions », « 2 poses », « aucune pose ni aucune transition ». */
export const posesAndTransitions = (poses: number, transitions: number): string => {
  if (poses === 0 && transitions === 0) return 'aucune pose ni aucune transition';
  const parts = [poses > 0 && plural(poses, 'pose'), transitions > 0 && plural(transitions, 'transition')];
  return parts.filter(Boolean).join(' et ');
};

const roleHeadings: Record<PracticeRole, string> = { base: `En base${thin}:`, flyer: `En flyer${thin}:` };

/** A line of the counter: « En base : » (semibold), then « 2 poses et 1 transition. » or « rien de coché. ». */
export type MasteryCounterLine = { readonly role: PracticeRole; readonly label: string; readonly count: string };

/**
 * R8 (décision 3): the counter, one line per role, base then flyer; a single sentence when nothing is checked. Never a
 * score: no « out of N ».
 */
export const masteryCounter = (
  counts: Record<PracticeRole, MasteryCount>,
):
  | { readonly kind: 'nothing'; readonly text: string }
  | { readonly kind: 'roles'; readonly lines: readonly MasteryCounterLine[] } => {
  const roles = ['base', 'flyer'] as const;
  if (roles.every((role) => counts[role].poses === 0 && counts[role].transitions === 0))
    return { kind: 'nothing', text: "Tu n'as encore rien coché." };
  return {
    kind: 'roles',
    lines: roles.map((role) => {
      const { poses, transitions } = counts[role];
      const count = poses === 0 && transitions === 0 ? 'rien de coché' : posesAndTransitions(poses, transitions);
      return { role, label: roleHeadings[role], count: `${count}.` };
    }),
  };
};

/** The title of a group of transitions (h3): « Depuis Bird ». */
export const transitionGroupTitle = (pose: Pick<RepertoirePose, 'name'>): string => `Depuis ${pose.name}`;

/** UX-94: under « Depuis Bird », « Vers Throne » or « Ninja Star, vers Star »; the boxes keep their full name. */
export const transitionRowLabel = (transition: {
  readonly name: string | null;
  readonly toPose: Pick<RepertoirePose, 'name'>;
}): string => (transition.name ? `${transition.name}, vers ${transition.toPose.name}` : `Vers ${transition.toPose.name}`);

/** R12: « Ses transitions », named « Ses transitions depuis Bird » (the end hidden visually, after a space). */
export const transitionsOfPoseLink = (pose: Pick<RepertoirePose, 'name'>) =>
  ({ visible: 'Ses transitions', hidden: `depuis ${pose.name}` }) as const;

type Section = 'poses' | 'transitions';
const sectionWord: Record<Section, string> = { poses: 'pose', transitions: 'transition' };

/** R10: a section of an empty catalog. */
export const sectionEmptyMessage = (section: Section): string =>
  `Le catalogue ne contient encore aucune ${sectionWord[section]}.`;

/** In the restricted view (D4), what is searched is only what the person knows. */
const known = (view: RepertoireView) => (view === 'known-only' ? ' que tu sais faire' : '');

/** UX-107: a section emptied by the search. */
export const sectionNoMatchMessage = (
  section: Section,
  search: string,
  view: RepertoireView = 'whole-catalog',
): string => `Aucune ${sectionWord[section]}${known(view)} ne correspond à ${quoted(search)}.`;

/** R7: nothing of the catalog matches the search. */
export const noMatchMessage = (search: string): string =>
  `Aucune pose ni aucune transition ne correspond à ${quoted(search)}.`;

/** D4, UX-106: nothing known matches the search. */
export const noKnownMatchMessage = (search: string): string =>
  `Aucune pose ni aucune transition${known('known-only')} ne correspond à ${quoted(search)}.`;

/** UX-101: told about half a second after the last key; in the restricted view, « … que tu sais faire … ». */
export const searchAnnouncement = (
  poses: number,
  transitions: number,
  view: RepertoireView = 'whole-catalog',
): string => {
  const total = poses + transitions;
  if (total === 0) return `Aucune pose ni aucune transition${known(view)} ne correspond.`;
  return `${posesAndTransitions(poses, transitions)}${known(view)} ${total > 1 ? 'correspondent' : 'correspond'}.`;
};

/** UX-102: told when the view changes. */
export const viewAnnouncement = (view: RepertoireView, poses: number, transitions: number): string =>
  `${myRepertoireLabels.views[view]}${thin}: ${posesAndTransitions(poses, transitions)}.`;
