import type { PosePhoto } from '../../domain/catalog/pose-photos';
import { fail, type Result } from '../../domain/common/result';
import { checkAltText, checkPhotoCredit } from '../../domain/shared-kernel/photo';
import type { PhotoInspector, PhotoReducer, SendingOptions } from '../photos/PhotoFilePort';
import { preparePhotoFile, type PhotoFileError, type PhotoFormInput } from '../photos/photo-sending';
import type { PosePhotosFailure, PosePhotosGateway } from './PosePhotosGateway';

// Story 10 « Photos des poses » (ADR 0039): adding a photo from its page, managing the photos of a pose.

/** What the site tells the validator when a photo is not added, corrected, chosen or removed. */
export type PosePhotosError =
  | { readonly kind: 'session-expired' }
  | { readonly kind: 'role-withdrawn' }
  | Exclude<PosePhotosFailure, { readonly kind: 'unauthenticated' | 'forbidden' | 'too-large' }>
  | PhotoFileError;

export type AddPosePhotoError = PosePhotosError;

const toError = (failure: PosePhotosFailure): PosePhotosError => {
  if (failure.kind === 'unauthenticated') return { kind: 'session-expired' };
  if (failure.kind === 'forbidden') return { kind: 'role-withdrawn' };
  if (failure.kind === 'too-large') return { kind: 'file-refused', reason: 'too-large' };
  return failure;
};

export type AddPosePhotoInput<F> = PhotoFormInput<F>;

/**
 * Adds a photo to a pose: every error of the form at once; the file checked, reduced when it is too heavy and the browser
 * can read it, then sent with its progress.
 */
export const addPosePhoto = async <F>(
  ports: {
    readonly inspector: PhotoInspector<F>;
    readonly reducer: PhotoReducer<F>;
    readonly gateway: PosePhotosGateway<F>;
  },
  poseId: string,
  input: AddPosePhotoInput<F>,
  options: SendingOptions,
): Promise<Result<PosePhoto, AddPosePhotoError>> => {
  const file = await preparePhotoFile(ports, input);
  if (!file.ok) return file;
  const answer = await ports.gateway.addPhoto(
    poseId,
    {
      file: file.value,
      altText: input.altText,
      credit: input.credit,
      rightsConfirmed: input.rightsConfirmed,
    },
    options,
  );
  return answer.ok ? answer : fail(toError(answer.error));
};

export const removePosePhoto = async <F>(
  gateway: PosePhotosGateway<F>,
  poseId: string,
  photoId: string,
): Promise<Result<void, PosePhotosError>> => {
  const answer = await gateway.removePhoto(poseId, photoId);
  return answer.ok ? answer : fail(toError(answer.error));
};

export const choosePosePhotoAsMain = async <F>(
  gateway: PosePhotosGateway<F>,
  poseId: string,
  photoId: string,
): Promise<Result<void, PosePhotosError>> => {
  const answer = await gateway.chooseMainPhoto(poseId, photoId);
  return answer.ok ? answer : fail(toError(answer.error));
};

/** Corrects the alternative text and the credit, with the rules of an addition (R14). */
export const correctPosePhoto = async <F>(
  gateway: PosePhotosGateway<F>,
  poseId: string,
  photoId: string,
  texts: { readonly altText: string; readonly credit: string },
): Promise<Result<PosePhoto, PosePhotosError>> => {
  const altText = checkAltText(texts.altText);
  const credit = checkPhotoCredit(texts.credit);
  if (altText || credit)
    return fail({
      kind: 'invalid-input',
      errors: { ...(altText ? { altText } : {}), ...(credit ? { credit } : {}) },
    });
  const answer = await gateway.correctPhoto(poseId, photoId, texts);
  return answer.ok ? answer : fail(toError(answer.error));
};
