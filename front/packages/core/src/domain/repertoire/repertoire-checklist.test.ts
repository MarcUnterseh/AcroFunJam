import { describe, expect, it } from 'vitest';
import type { Repertoire, RepertoirePose, TransitionOfPoses } from './repertoire';
import { posesWithPresentedTransitions, repertoireChecklist } from './repertoire-checklist';

// Story 15b (R2, R6, R7, R10, R12, D3, D4, UX-105 to UX-107): what the page « Ce que je sais faire » presents.

const bird: RepertoirePose = { id: 'pose-bird', name: 'Bird' };
const star: RepertoirePose = { id: 'pose-star', name: 'Star' };
const throne: RepertoirePose = { id: 'pose-throne', name: 'Throne' };
const birdToThrone: TransitionOfPoses = { id: 't-bird-throne', name: null, fromPose: bird, toPose: throne };
const ninjaStar: TransitionOfPoses = { id: 't-ninja-star', name: 'Ninja Star', fromPose: star, toPose: star };
const throneToBird: TransitionOfPoses = { id: 't-throne-bird', name: null, fromPose: throne, toPose: bird };

const catalog = { poses: [bird, star, throne], transitions: [birdToThrone, ninjaStar, throneToBird] };
const nothing: Repertoire = { poses: [], transitions: [] };

const knowing = (poses: readonly RepertoirePose[], transitions: readonly TransitionOfPoses[] = []): Repertoire => ({
  poses: poses.map((pose) => ({ ...pose, practiceRoles: ['base'] })),
  transitions: transitions.map((transition) => ({ ...transition, practiceRoles: ['flyer'] })),
});

const presentedTransitions = (checklist: ReturnType<typeof repertoireChecklist>) =>
  checklist.groups.flatMap((group) => group.transitions);

describe('repertoireChecklist', () => {
  it('should present every pose and transition when the view is the whole catalog', () => {
    const checklist = repertoireChecklist(catalog, nothing, 'whole-catalog', '');

    expect(checklist.poses).toEqual([bird, star, throne]);
    expect(presentedTransitions(checklist)).toEqual([birdToThrone, ninjaStar, throneToBird]);
    expect(checklist.outcome).toEqual({ kind: 'presented', poses: 'presented', transitions: 'presented' });
  });

  it('should group the transitions by start pose, in the order given', () => {
    const checklist = repertoireChecklist(catalog, nothing, 'whole-catalog', '');

    expect(checklist.groups).toEqual([
      { fromPose: bird, transitions: [birdToThrone] },
      { fromPose: star, transitions: [ninjaStar] },
      { fromPose: throne, transitions: [throneToBird] },
    ]);
  });

  it('should present a transition from a pose to itself once, under its start pose', () => {
    const checklist = repertoireChecklist({ poses: [star], transitions: [ninjaStar] }, nothing, 'whole-catalog', '');

    expect(checklist.groups).toEqual([{ fromPose: star, transitions: [ninjaStar] }]);
  });

  it('should present only the items checked in a role when the view is known-only', () => {
    const checklist = repertoireChecklist(catalog, knowing([bird], [ninjaStar]), 'known-only', '');

    expect(checklist.poses).toEqual([bird]);
    expect(presentedTransitions(checklist)).toEqual([ninjaStar]);
  });

  it('should keep an item unchecked since it was retained when the view is known-only', () => {
    // The repertoire retained at the last loading, change of view or search: the list does not move under the pointer.
    const retained = knowing([bird]);

    const checklist = repertoireChecklist(catalog, retained, 'known-only', '');

    expect(checklist.poses).toEqual([bird]);
  });

  it('should leave out an empty section of the known-only view when nothing is searched', () => {
    const checklist = repertoireChecklist(catalog, knowing([bird]), 'known-only', '');

    expect(checklist.outcome).toEqual({ kind: 'presented', poses: 'presented', transitions: 'omitted' });
  });

  it('should match a pose by its name and a transition by its name or one of its poses', () => {
    expect(repertoireChecklist(catalog, nothing, 'whole-catalog', 'bird')).toMatchObject({
      poses: [bird],
      groups: [
        { fromPose: bird, transitions: [birdToThrone] },
        { fromPose: throne, transitions: [throneToBird] },
      ],
    });
    expect(presentedTransitions(repertoireChecklist(catalog, nothing, 'whole-catalog', 'NINJA'))).toEqual([
      ninjaStar,
    ]);
    expect(repertoireChecklist(catalog, nothing, 'whole-catalog', 'star').poses).toEqual([star]);
  });

  it('should apply the search to the known-only view', () => {
    const checklist = repertoireChecklist(catalog, knowing([bird, star]), 'known-only', 'bird');

    expect(checklist.poses).toEqual([bird]);
    expect(checklist.groups).toEqual([]);
  });

  it('should say that a section of the catalog is empty when nothing is searched', () => {
    const checklist = repertoireChecklist({ poses: [bird], transitions: [] }, nothing, 'whole-catalog', '');

    expect(checklist.outcome).toEqual({ kind: 'presented', poses: 'presented', transitions: 'catalog-empty' });
  });

  it('should say that a section has no match when the other one presents something', () => {
    const checklist = repertoireChecklist(catalog, nothing, 'whole-catalog', 'NINJA');

    expect(checklist.outcome).toEqual({ kind: 'presented', poses: 'no-match', transitions: 'presented' });
  });

  it('should say that nothing matches when both sections are empty after a search', () => {
    expect(repertoireChecklist(catalog, nothing, 'whole-catalog', 'Hand to Hand').outcome).toEqual({
      kind: 'no-match',
    });
  });

  it('should say that nothing is known yet when the known-only view has an empty repertoire', () => {
    expect(repertoireChecklist(catalog, nothing, 'known-only', '').outcome).toEqual({ kind: 'nothing-known' });
    expect(repertoireChecklist(catalog, nothing, 'known-only', 'bird').outcome).toEqual({ kind: 'nothing-known' });
  });

  it('should say that nothing known matches when the known-only view has no match', () => {
    expect(repertoireChecklist(catalog, knowing([star]), 'known-only', 'bird').outcome).toEqual({
      kind: 'no-known-match',
    });
  });
});

describe('posesWithPresentedTransitions', () => {
  it('should offer the transitions of a pose only when its group is presented', () => {
    const checklist = repertoireChecklist(catalog, knowing([bird, star], [ninjaStar]), 'known-only', '');

    expect(posesWithPresentedTransitions(checklist)).toEqual(new Set(['pose-star']));
  });
});
