import { practiceRoles, type PracticeRole, type Repertoire } from './repertoire';

/** How many poses and transitions are known in a role. */
export type MasteryCount = { readonly poses: number; readonly transitions: number };

/** What is known in each practice role: the counts of the counter (R8). */
export type MasteryCounts = Readonly<Record<PracticeRole, MasteryCount>>;

/**
 * Story 15b, R8 (décision 3): the counter of the page, by practice role, over the whole repertoire (whatever the view and
 * the search); an item checked in both roles counts in both. Never a score: no « out of N ».
 */
export const countMasteries = (repertoire: Repertoire): MasteryCounts => {
  const inRole = (role: PracticeRole) => (element: { readonly practiceRoles: readonly PracticeRole[] }) =>
    element.practiceRoles.includes(role);
  const [base, flyer] = practiceRoles.map((role) => ({
    poses: repertoire.poses.filter(inRole(role)).length,
    transitions: repertoire.transitions.filter(inRole(role)).length,
  }));
  return { base: base!, flyer: flyer! };
};
