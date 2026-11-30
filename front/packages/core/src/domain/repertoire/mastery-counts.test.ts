import { describe, expect, it } from 'vitest';
import type { Repertoire } from './repertoire';
import { countMasteries } from './mastery-counts';

// Story 15b, R8 (décision 3): how many poses and transitions the person knows, in each practice role.
const bird = { id: 'pose-bird', name: 'Bird' };
const star = { id: 'pose-star', name: 'Star' };
const ninjaStar = { id: 't-ninja-star', name: 'Ninja Star', fromPose: star, toPose: star };

describe('countMasteries', () => {
  it('should count nothing when the repertoire is empty', () => {
    expect(countMasteries({ poses: [], transitions: [] })).toEqual({
      base: { poses: 0, transitions: 0 },
      flyer: { poses: 0, transitions: 0 },
    });
  });

  it('should count an item in each role it is checked in', () => {
    const repertoire: Repertoire = {
      poses: [
        { ...bird, practiceRoles: ['base', 'flyer'] },
        { ...star, practiceRoles: ['base'] },
      ],
      transitions: [{ ...ninjaStar, practiceRoles: ['flyer'] }],
    };

    expect(countMasteries(repertoire)).toEqual({
      base: { poses: 2, transitions: 0 },
      flyer: { poses: 1, transitions: 1 },
    });
  });
});
