// Story 15 « Déclarer ce que je maîtrise » (ADR 0043): the repertoire of a practitioner, as the API presents it.
// The business term is « maîtrise » (mastery); the site says « Je sais faire ».

/** The role in which one masters an element: for a transition where the roles swap, the role held at its start. */
export type PracticeRole = 'base' | 'flyer';

/** The practice roles, in the order of the API (base, then flyer). */
export const practiceRoles: readonly PracticeRole[] = ['base', 'flyer'];

/** Codes the site does not know (a newer API) are ignored rather than trusted. */
export const isPracticeRole = (code: string): code is PracticeRole =>
  (practiceRoles as readonly string[]).includes(code);

/** An element of the catalog a practitioner may master: a pose or a transition, by its identifier. */
export type CatalogItem = { readonly kind: 'pose' | 'transition'; readonly id: string };

export type RepertoirePose = { readonly id: string; readonly name: string };

/** A transition by its poses (and its name, if any). */
export type TransitionOfPoses = {
  readonly id: string;
  readonly name: string | null;
  readonly fromPose: RepertoirePose;
  readonly toPose: RepertoirePose;
};

/** A pose of the repertoire, under its current name, with the roles in which it is mastered (never none). */
export type MasteredPose = RepertoirePose & { readonly practiceRoles: readonly PracticeRole[] };

export type MasteredTransition = TransitionOfPoses & { readonly practiceRoles: readonly PracticeRole[] };

/** An element of the catalog with what the repertoire shows of it: a pose by its name, a transition by its poses. */
export type NamedItem =
  ({ readonly kind: 'pose' } & RepertoirePose) | ({ readonly kind: 'transition' } & TransitionOfPoses);

/** What a practitioner declared mastering: the poses, then the transitions, in the order of the repertoire. */
export type Repertoire = {
  readonly poses: readonly MasteredPose[];
  readonly transitions: readonly MasteredTransition[];
};

export const emptyRepertoire: Repertoire = { poses: [], transitions: [] };

/** The roles in which the element is mastered: none when it is not in the repertoire. */
export const masteredRoles = (repertoire: Repertoire, item: CatalogItem): readonly PracticeRole[] => {
  const elements = item.kind === 'pose' ? repertoire.poses : repertoire.transitions;
  return elements.find((element) => element.id === item.id)?.practiceRoles ?? [];
};

/**
 * M15 (décision 3): the poses of a transition just checked in a role, that are not yet mastered in this role: its
 * starting pose, then its arriving pose, once only for a washing machine. Nothing is implied by the domain (Q342): the
 * site only suggests checking them.
 */
export const posesToSuggest = (
  repertoire: Repertoire,
  transition: TransitionOfPoses,
  role: PracticeRole,
): readonly RepertoirePose[] => {
  const poses =
    transition.fromPose.id === transition.toPose.id
      ? [transition.fromPose]
      : [transition.fromPose, transition.toPose];
  return poses.filter((pose) => !masteredRoles(repertoire, { kind: 'pose', id: pose.id }).includes(role));
};

/**
 * The repertoire once the mastery of the element in the role is declared (true) or withdrawn (false), as the API
 * records it (M1 to M4): the roles in the order base then flyer, an element without any role leaves the repertoire, an
 * element already there keeps its place, a new one comes last (the order of the repertoire is the API's).
 */
export const withMastery = (
  repertoire: Repertoire,
  item: NamedItem,
  role: PracticeRole,
  declared: boolean,
): Repertoire => {
  const rolesAfter = (roles: readonly PracticeRole[]) =>
    practiceRoles.filter((each) => (each === role ? declared : roles.includes(each)));
  const changed = <T extends { readonly id: string; readonly practiceRoles: readonly PracticeRole[] }>(
    elements: readonly T[],
    added: T,
  ): readonly T[] => {
    const known = elements.some((element) => element.id === item.id);
    const all = known ? elements : [...elements, added];
    return all
      .map((element) =>
        element.id === item.id ? { ...element, practiceRoles: rolesAfter(element.practiceRoles) } : element,
      )
      .filter((element) => element.practiceRoles.length > 0);
  };
  if (item.kind === 'pose') {
    const pose: MasteredPose = { id: item.id, name: item.name, practiceRoles: [] };
    return { ...repertoire, poses: changed(repertoire.poses, pose) };
  }
  const transition: MasteredTransition = {
    id: item.id,
    name: item.name,
    fromPose: item.fromPose,
    toPose: item.toPose,
    practiceRoles: [],
  };
  return { ...repertoire, transitions: changed(repertoire.transitions, transition) };
};
