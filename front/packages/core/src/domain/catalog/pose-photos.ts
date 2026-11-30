import { maxPhotosPerPose, type PhotoSources } from '../shared-kernel/photo';

// Story 10 « Photos des poses » (ADR 0039): the photos of a pose as the site presents them and manages them. What the
// site checks before sending a photo is in the shared kernel (shared-kernel/photo.ts, story 11).

/**
 * A photo of a pose (glossary « Photo »): its alternative text (null when it has none, revision of 2026-11-26), its
 * credit, its upright dimensions, its sizes.
 */
export type PosePhoto = {
  readonly id: string;
  readonly altText: string | null;
  readonly credit: string;
  readonly width: number;
  readonly height: number;
  readonly sources: PhotoSources;
};

/** Another photo can be added while the pose has fewer than 5 (R11). */
export const canAddPhoto = (count: number): boolean => count < maxPhotosPerPose;

/**
 * What removing a photo changes, said in its confirmation: the main photo (the next one takes over), the last one (the
 * pose will have none), or another one.
 */
export const removalConsequence = (
  photos: readonly PosePhoto[],
  photoId: string,
): 'main' | 'last' | 'other' => {
  if (photos.length === 1) return 'last';
  return photos[0]?.id === photoId ? 'main' : 'other';
};

/** The photo enlarged by the address (`?photo=2`, from 1), among so many; null when there is none. */
export const enlargedPhotoIndex = (param: string | null, count: number): number | null => {
  if (param === null || !/^\d+$/.test(param)) return null;
  const position = Number(param);
  return position >= 1 && position <= count ? position - 1 : null;
};
