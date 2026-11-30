import { fail, ok, type Result } from '../../domain/common/result';
import { photoProposalAccess, type PhotoProposalAccess } from '../../domain/contribution/photo-proposal';
import type { PhotoInspector, PhotoReducer, SendingOptions } from '../photos/PhotoFilePort';
import { preparePhotoFile, type PhotoFileError, type PhotoFormInput } from '../photos/photo-sending';
import type {
  PhotoProposalFailure,
  PhotoProposalGateway,
  PhotoProposalOutcome,
  WithdrawalFailure,
} from './PhotoProposalGateway';

// Story 11 « Proposer des photos d'une pose » (ADR 0042): proposing a photo of a published pose from its page, knowing
// beforehand whether it is possible (UX-61), and withdrawing it while it is pending (P18).

/** What the site tells the contributor when a photo is not proposed. */
export type ProposePhotoError =
  | { readonly kind: 'session-expired' }
  | Exclude<PhotoProposalFailure, { readonly kind: 'unauthenticated' | 'too-large' }>
  | PhotoFileError;

const toError = (failure: PhotoProposalFailure): ProposePhotoError => {
  if (failure.kind === 'unauthenticated') return { kind: 'session-expired' };
  if (failure.kind === 'too-large') return { kind: 'file-refused', reason: 'too-large' };
  return failure;
};

/**
 * Proposes a photo of a pose: every error of the form at once; the file checked, reduced when it is too heavy and the
 * browser can read it, then sent with its progress.
 */
export const proposePosePhoto = async <F>(
  ports: {
    readonly inspector: PhotoInspector<F>;
    readonly reducer: PhotoReducer<F>;
    readonly gateway: PhotoProposalGateway<F>;
  },
  poseId: string,
  input: PhotoFormInput<F>,
  options: SendingOptions,
): Promise<Result<PhotoProposalOutcome, ProposePhotoError>> => {
  const file = await preparePhotoFile(ports, input);
  if (!file.ok) return file;
  const answer = await ports.gateway.proposePhoto(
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

/**
 * The confirmation of the rights is about a file (UX-70): after an expired session, the photo is to be chosen again, so
 * the box is unticked; after any other failure, the whole input is kept.
 */
export const keepsRightsConfirmation = (error: { readonly kind: string }): boolean =>
  error.kind !== 'session-expired';

export type PhotoProposalAccessError =
  { readonly kind: 'session-expired' } | { readonly kind: 'unreachable' } | { readonly kind: 'outdated' };

/**
 * Whether the contributor may propose a photo of a pose that has so many photos: known as soon as the page is opened,
 * before the photo is chosen (UX-61).
 */
export const getPhotoProposalAccess = async <F>(
  gateway: PhotoProposalGateway<F>,
  photoCount: number,
): Promise<Result<PhotoProposalAccess, PhotoProposalAccessError>> => {
  const pending = await gateway.countMyPendingPhotoProposals();
  if (!pending.ok)
    return fail(pending.error.kind === 'unauthenticated' ? { kind: 'session-expired' } : pending.error);
  return ok(photoProposalAccess({ photoCount, pending: pending.value }));
};

export type WithdrawalError =
  { readonly kind: 'session-expired' } | Exclude<WithdrawalFailure, { readonly kind: 'unauthenticated' }>;

/** Withdraws a photo proposal of the requester, pending only (P18): the photo is deleted. */
export const withdrawPhotoProposal = async <F>(
  gateway: PhotoProposalGateway<F>,
  proposalId: string,
): Promise<Result<void, WithdrawalError>> => {
  const answer = await gateway.withdrawPhotoProposal(proposalId);
  if (answer.ok) return answer;
  return fail(answer.error.kind === 'unauthenticated' ? { kind: 'session-expired' } : answer.error);
};
