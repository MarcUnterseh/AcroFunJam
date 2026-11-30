import { describe, expect, it } from 'vitest';
import {
  emptyRepertoire,
  isPracticeRole,
  masteredRoles,
  posesToSuggest,
  withMastery,
  type Repertoire,
  type TransitionOfPoses,
} from './repertoire';

const throne = { id: 'pose-throne', name: 'Throne' };
const bird = { id: 'pose-bird', name: 'Bird' };
const star = { id: 'pose-star', name: 'Star' };

const throneToBird: TransitionOfPoses = { id: 't-throne-bird', name: null, fromPose: throne, toPose: bird };
const ninjaStar: TransitionOfPoses = { id: 't-ninja-star', name: 'Ninja Star', fromPose: star, toPose: star };

const repertoire = (overrides: Partial<Repertoire> = {}): Repertoire => ({
  ...emptyRepertoire,
  ...overrides,
});

describe('isPracticeRole', () => {
  it.each(['base', 'flyer'])('should accept the practice role code "%s"', (code) => {
    expect(isPracticeRole(code)).toBe(true);
  });

  it.each(['spotter', 'Base', ''])('should reject an unknown practice role code "%s"', (code) => {
    expect(isPracticeRole(code)).toBe(false);
  });
});

describe('masteredRoles', () => {
  it('should return no role when the item is not in the repertoire', () => {
    expect(masteredRoles(emptyRepertoire, { kind: 'pose', id: bird.id })).toEqual([]);
  });

  it('should return base and flyer when both are declared', () => {
    const mine = repertoire({ poses: [{ ...bird, practiceRoles: ['base', 'flyer'] }] });

    expect(masteredRoles(mine, { kind: 'pose', id: bird.id })).toEqual(['base', 'flyer']);
  });

  it('should tell a transition from a pose of the same identifier', () => {
    const mine = repertoire({
      transitions: [{ ...throneToBird, id: 'same-id', practiceRoles: ['flyer'] }],
    });

    expect(masteredRoles(mine, { kind: 'pose', id: 'same-id' })).toEqual([]);
    expect(masteredRoles(mine, { kind: 'transition', id: 'same-id' })).toEqual(['flyer']);
  });
});

describe('posesToSuggest', () => {
  it('should suggest both poses when neither is mastered in the role', () => {
    expect(posesToSuggest(emptyRepertoire, throneToBird, 'base')).toEqual([throne, bird]);
  });

  it('should suggest only Bird when Throne is mastered in the role', () => {
    const mine = repertoire({ poses: [{ ...throne, practiceRoles: ['base'] }] });

    expect(posesToSuggest(mine, throneToBird, 'base')).toEqual([bird]);
  });

  it('should suggest Throne again when it is mastered in the other role only', () => {
    const mine = repertoire({ poses: [{ ...throne, practiceRoles: ['flyer'] }] });

    expect(posesToSuggest(mine, throneToBird, 'base')).toEqual([throne, bird]);
  });

  it('should suggest nothing when both poses are mastered in the role', () => {
    const mine = repertoire({
      poses: [
        { ...bird, practiceRoles: ['flyer'] },
        { ...throne, practiceRoles: ['base', 'flyer'] },
      ],
    });

    expect(posesToSuggest(mine, throneToBird, 'flyer')).toEqual([]);
  });

  it('should suggest the pose once when the transition is a washing machine', () => {
    expect(posesToSuggest(emptyRepertoire, ninjaStar, 'base')).toEqual([star]);
  });
});

describe('withMastery', () => {
  const birdPose = { kind: 'pose', ...bird } as const;

  it('should add the element with the role when it is not in the repertoire yet', () => {
    expect(withMastery(emptyRepertoire, birdPose, 'flyer', true)).toEqual(
      repertoire({ poses: [{ ...bird, practiceRoles: ['flyer'] }] }),
    );
  });

  it('should add the role to the roles already declared, in the order base then flyer', () => {
    const mine = repertoire({ poses: [{ ...bird, practiceRoles: ['flyer'] }] });

    expect(masteredRoles(withMastery(mine, birdPose, 'base', true), birdPose)).toEqual(['base', 'flyer']);
  });

  it('should keep the other role when one is withdrawn', () => {
    const mine = repertoire({ poses: [{ ...bird, practiceRoles: ['base', 'flyer'] }] });

    expect(withMastery(mine, birdPose, 'flyer', false)).toEqual(
      repertoire({ poses: [{ ...bird, practiceRoles: ['base'] }] }),
    );
  });

  it('should remove the element when its last role is withdrawn', () => {
    const mine = repertoire({
      poses: [
        { ...bird, practiceRoles: ['base'] },
        { ...throne, practiceRoles: ['base'] },
      ],
    });

    expect(withMastery(mine, birdPose, 'base', false)).toEqual(
      repertoire({ poses: [{ ...throne, practiceRoles: ['base'] }] }),
    );
  });

  it('should keep its place in the repertoire when the element is already there', () => {
    const mine = repertoire({
      poses: [
        { ...bird, practiceRoles: ['base'] },
        { ...throne, practiceRoles: ['base'] },
      ],
    });

    expect(withMastery(mine, birdPose, 'flyer', true).poses.map((pose) => pose.id)).toEqual([
      bird.id,
      throne.id,
    ]);
  });

  it('should change nothing when a mastery absent is withdrawn', () => {
    expect(withMastery(emptyRepertoire, birdPose, 'base', false)).toEqual(emptyRepertoire);
  });

  it('should add a transition with its poses, apart from a pose of the same identifier', () => {
    const mine = repertoire({ poses: [{ ...bird, id: throneToBird.id, practiceRoles: ['base'] }] });

    const after = withMastery(mine, { kind: 'transition', ...throneToBird }, 'base', true);

    expect(after.transitions).toEqual([{ ...throneToBird, practiceRoles: ['base'] }]);
    expect(after.poses).toEqual(mine.poses);
  });
});
