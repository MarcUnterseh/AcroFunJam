import { describe, expect, it } from 'vitest';
import { canAddPhoto, enlargedPhotoIndex, removalConsequence, type PosePhoto } from './pose-photos';
import { maxPhotosPerPose } from '../shared-kernel/photo';

// Story 10 « Photos des poses » (ADR 0039): how the site presents the photos of a pose and manages them.

const photo = (id: string): PosePhoto => ({
  id,
  altText: id,
  credit: 'Léa Martin',
  width: 1600,
  height: 1200,
  sources: { thumbnail: `/t/${id}`, page: `/p/${id}`, enlarged: `/e/${id}` },
});

describe('canAddPhoto and removalConsequence', () => {
  it('should allow adding a photo until there are 5', () => {
    expect(maxPhotosPerPose).toBe(5);
    expect(canAddPhoto(4)).toBe(true);
    expect(canAddPhoto(5)).toBe(false);
  });

  it.each([
    [['a'], 'a', 'last'],
    [['a', 'b'], 'a', 'main'],
    [['a', 'b'], 'b', 'other'],
  ] as const)('should tell what removing %j changes (%s)', (ids, removed, consequence) => {
    expect(removalConsequence(ids.map(photo), removed)).toBe(consequence);
  });
});

describe('enlargedPhotoIndex', () => {
  it.each([
    ['2', 3, 1],
    ['1', 3, 0],
    ['4', 3, null],
    ['0', 3, null],
    ['deux', 3, null],
    [null, 3, null],
  ] as const)('should read ?photo=%s among %d photos as the index %s', (param, count, index) => {
    expect(enlargedPhotoIndex(param, count)).toBe(index);
  });
});
