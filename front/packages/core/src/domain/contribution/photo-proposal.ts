import { fail, ok, type Result } from '../common/result';
import {
  checkAltText,
  checkPhotoCredit,
  maxPhotosPerPose,
  normalizedPhotoText,
  type TextError,
} from '../shared-kernel/photo';

// Story 11 « Proposer des photos d'une pose » (ADR 0042): a photo proposed for a published pose, one photo per proposal
// (Q314), checked by a validator, who may correct its alternative text and its credit before publishing it.

/** The texts and the upright dimensions of a proposed photo (glossary « Photo proposée »). */
export type ProposedPhoto = {
  readonly altText: string | null;
  readonly credit: string;
  readonly width: number;
  readonly height: number;
};

/** The published pose a photo is proposed for, under its current name. */
export type PhotoPose = { readonly id: string; readonly name: string };

/**
 * The invitation « Proposer une photo » of the page of a pose (P22): for a person who may propose, but not for a
 * validator or an administrator (who adds the photo directly, story 10), and not for a pose with 5 photos.
 */
export const invitesToProposePhoto = ({
  mayPropose,
  managesPhotos,
  photoCount,
}: {
  readonly mayPropose: boolean;
  readonly managesPhotos: boolean;
  readonly photoCount: number;
}): boolean => mayPropose && !managesPhotos && photoCount < maxPhotosPerPose;

/** A contributor has 10 photos pending validation at most (P10); the API stays master of it. */
export const maxPendingPhotoProposals = 10;

/** The photos of the contributor pending validation, and the maximum (P10, UX-61). */
export type PendingPhotoProposals = { readonly count: number; readonly max: number };

/** Whether the contributor may propose a photo of this pose, known as soon as the page is opened (UX-61). */
export type PhotoProposalAccess =
  | { readonly kind: 'allowed' }
  /** The pose has 5 photos (P8): told before the pending limit (decision of 2026-11-27). */
  | { readonly kind: 'pose-full' }
  /** The contributor has 10 photos pending validation (P10). */
  | { readonly kind: 'pending-limit'; readonly max: number };

export const photoProposalAccess = ({
  photoCount,
  pending,
}: {
  readonly photoCount: number;
  readonly pending: PendingPhotoProposals;
}): PhotoProposalAccess => {
  if (photoCount >= maxPhotosPerPose) return { kind: 'pose-full' };
  if (pending.count >= pending.max) return { kind: 'pending-limit', max: pending.max };
  return { kind: 'allowed' };
};

/**
 * A text of a photo the validator changed before accepting (glossary « Ajustement », P14): proposed → retained. The
 * alternative text may be given, corrected or removed (null); the credit only corrected.
 */
export type PhotoAdjustment =
  | { readonly field: 'altText'; readonly proposed: string | null; readonly retained: string | null }
  | { readonly field: 'credit'; readonly proposed: string; readonly retained: string };

/** What the validator typed in the adjustment zone of a photo card. */
export type PhotoAdjustmentInput = { readonly altText: string; readonly credit: string };

export type PhotoAdjustmentErrors = { readonly altText?: 'too-long'; readonly credit?: TextError };

/** The adjustment zone opens with the proposed texts (an empty alternative text when there is none). */
export const photoAdjustmentInputOf = (photo: {
  readonly altText: string | null;
  readonly credit: string;
}): PhotoAdjustmentInput => ({ altText: photo.altText ?? '', credit: photo.credit });

/**
 * The texts the validator changed, in the order of the form, compared once the superfluous spaces are removed, as the
 * API does: a correction of spaces only is no adjustment. The rules of an addition apply (P6).
 */
export const photoAdjustmentsOf = (
  proposed: { readonly altText: string | null; readonly credit: string },
  input: PhotoAdjustmentInput,
): Result<PhotoAdjustment[], PhotoAdjustmentErrors> => {
  const altTextError = checkAltText(input.altText);
  const creditError = checkPhotoCredit(input.credit);
  if (altTextError || creditError)
    return fail({
      ...(altTextError ? { altText: altTextError } : {}),
      ...(creditError ? { credit: creditError } : {}),
    });
  const altText = normalizedPhotoText(input.altText) || null;
  const credit = normalizedPhotoText(input.credit);
  const adjustments: PhotoAdjustment[] = [];
  if (altText !== proposed.altText)
    adjustments.push({ field: 'altText', proposed: proposed.altText, retained: altText });
  if (credit !== proposed.credit)
    adjustments.push({ field: 'credit', proposed: proposed.credit, retained: credit });
  return ok(adjustments);
};
