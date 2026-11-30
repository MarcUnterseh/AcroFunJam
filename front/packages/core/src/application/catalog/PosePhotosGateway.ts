import type { PosePhoto } from '../../domain/catalog/pose-photos';
import type { SendingOptions } from '../photos/PhotoFilePort';
import type { Result } from '../../domain/common/result';

// Story 10 « Photos des poses » (ADR 0039). F is the file type of the platform (a File in the browser), opaque to core.
// The ports that read and reduce the chosen file are shared with the proposals of photos (photos/PhotoFilePort.ts).

/** Why the API did not add, remove, choose or correct a photo. */
export type PosePhotosFailure =
  | { readonly kind: 'unauthenticated' }
  | { readonly kind: 'forbidden' }
  /** The pose is not (any longer) in the catalog. */
  | { readonly kind: 'not-found' }
  /** The photo was removed meanwhile. */
  | { readonly kind: 'photo-not-found' }
  /** Another photo took the last place meanwhile. */
  | { readonly kind: 'limit-reached' }
  /** More than 10 MiB (413). */
  | { readonly kind: 'too-large' }
  /** A content refused by the API: its code (photo.too-small, photo.credit-not-an-author…). */
  | { readonly kind: 'invalid'; readonly code: string }
  /** The sending was cancelled by the person. */
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'unreachable' }
  | { readonly kind: 'outdated' };

export type AddPhotoInput<F> = {
  readonly file: F;
  readonly altText: string;
  readonly credit: string;
  readonly rightsConfirmed: boolean;
};

/** Port: the photos of a pose in the API (adapter: @acrofunjam/api-client, with the progress of the sending). */
export interface PosePhotosGateway<F> {
  addPhoto(
    poseId: string,
    input: AddPhotoInput<F>,
    options: SendingOptions,
  ): Promise<Result<PosePhoto, PosePhotosFailure>>;
  removePhoto(poseId: string, photoId: string): Promise<Result<void, PosePhotosFailure>>;
  chooseMainPhoto(poseId: string, photoId: string): Promise<Result<void, PosePhotosFailure>>;
  correctPhoto(
    poseId: string,
    photoId: string,
    texts: { readonly altText: string; readonly credit: string },
  ): Promise<Result<PosePhoto, PosePhotosFailure>>;
}
