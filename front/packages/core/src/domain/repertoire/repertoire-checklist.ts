import { nameMatches } from '../shared-kernel/name-search';
import type { Repertoire, RepertoirePose, TransitionOfPoses } from './repertoire';

// Story 15b « Mon répertoire » (ADR 0044): what the page « Ce que je sais faire » presents of the catalog, composed on the
// client from the poses, the transitions and the repertoire. Generic on structural types: the repertoire never imports
// the catalog, the site joins them.

/** « Tout le catalogue » (at arrival) or « Seulement ce que je sais faire » (D2). */
export type RepertoireView = 'whole-catalog' | 'known-only';

export const repertoireViews: readonly RepertoireView[] = ['whole-catalog', 'known-only'];

/** The transitions presented under « Depuis Bird »: those starting from that pose, in the order of the catalog. */
export type TransitionGroup<T extends TransitionOfPoses> = {
  readonly fromPose: RepertoirePose;
  readonly transitions: readonly T[];
};

/**
 * What a section shows: its items, « Le catalogue ne contient encore aucune … » (R10), « Aucune … ne correspond à … »
 * (UX-107), or nothing at all (an empty section of the known-only view, without any search).
 */
export type SectionOutcome = 'presented' | 'catalog-empty' | 'no-match' | 'omitted';

export type ChecklistOutcome =
  | { readonly kind: 'presented'; readonly poses: SectionOutcome; readonly transitions: SectionOutcome }
  /** R7: nothing of the catalog matches the search. */
  | { readonly kind: 'no-match' }
  /** UX-105: the known-only view of an empty repertoire. */
  | { readonly kind: 'nothing-known' }
  /** D4, UX-106: nothing known matches the search. */
  | { readonly kind: 'no-known-match' };

export type RepertoireChecklist<P extends RepertoirePose, T extends TransitionOfPoses> = {
  readonly poses: readonly P[];
  readonly groups: readonly TransitionGroup<T>[];
  readonly outcome: ChecklistOutcome;
};

const knownIds = (repertoire: Repertoire) =>
  new Set([...repertoire.poses, ...repertoire.transitions].map((element) => element.id));

const groupByStartPose = <T extends TransitionOfPoses>(transitions: readonly T[]): TransitionGroup<T>[] => {
  const groups = new Map<string, { fromPose: RepertoirePose; transitions: T[] }>();
  for (const transition of transitions) {
    const group = groups.get(transition.fromPose.id);
    if (group) group.transitions.push(transition);
    else groups.set(transition.fromPose.id, { fromPose: transition.fromPose, transitions: [transition] });
  }
  return [...groups.values()];
};

/**
 * The poses and the transitions presented in the view, restricted by the search (R2, R6, R7), in the order given (the
 * API's: the site never sorts). `retained`: the repertoire as it was at the last loading, change of view or search (D3):
 * an item unchecked since stays presented in the known-only view, and accepting a suggestion inserts nothing in it.
 */
export const repertoireChecklist = <P extends RepertoirePose, T extends TransitionOfPoses>(
  catalog: { readonly poses: readonly P[]; readonly transitions: readonly T[] },
  retained: Repertoire,
  view: RepertoireView,
  search: string,
): RepertoireChecklist<P, T> => {
  const known = knownIds(retained);
  const inView = (item: { readonly id: string }) => view === 'whole-catalog' || known.has(item.id);
  const poses = catalog.poses.filter((pose) => inView(pose) && nameMatches(pose.name, search));
  const transitions = catalog.transitions.filter(
    (transition) =>
      inView(transition) &&
      [transition.name ?? '', transition.fromPose.name, transition.toPose.name].some((name) =>
        nameMatches(name, search),
      ),
  );
  const groups = groupByStartPose(transitions);
  const searching = !nameMatches('', search);

  if (view === 'known-only' && known.size === 0) return { poses, groups, outcome: { kind: 'nothing-known' } };
  if (poses.length === 0 && transitions.length === 0 && (searching || view === 'known-only'))
    return { poses, groups, outcome: { kind: view === 'known-only' ? 'no-known-match' : 'no-match' } };

  const sectionOutcome = (count: number): SectionOutcome => {
    if (count > 0) return 'presented';
    if (searching) return 'no-match';
    return view === 'whole-catalog' ? 'catalog-empty' : 'omitted';
  };
  return {
    poses,
    groups,
    outcome: {
      kind: 'presented',
      poses: sectionOutcome(poses.length),
      transitions: sectionOutcome(transitions.length),
    },
  };
};

/** R12: the poses whose group « Depuis … » is presented, offered the link « Ses transitions ». */
export const posesWithPresentedTransitions = (
  checklist: Pick<RepertoireChecklist<RepertoirePose, TransitionOfPoses>, 'groups'>,
): ReadonlySet<string> => new Set(checklist.groups.map((group) => group.fromPose.id));
