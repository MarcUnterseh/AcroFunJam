import type { Result } from '../../domain/common/result';
import type { PendingPhotoProposals } from '../../domain/contribution/photo-proposal';
import type { SendingOptions } from '../photos/PhotoFilePort';

// Story 11 « Proposer des photos d'une pose » (ADR 0042). F is the file type of the platform (a File in the browser),
// opaque to core.

/** What became of a received photo, as stated by the API (ADR 0019): "received" when its status cannot be read. */
export type PhotoProposalOutcome = { readonly status: 'pending' | 'published' | 'received' };

/** Why the API did not receive a photo proposal. */
export type PhotoProposalFailure =
  /** Visitor, expired session or deleted account (401, ADR 0018). */
  | { readonly kind: 'unauthenticated' }
  /** The pose is not (any longer) published. */
  | { readonly kind: 'not-found' }
  /** The pose reached 5 photos meanwhile (P8). */
  | { readonly kind: 'pose-photo-limit-reached' }
  /** The contributor reached 10 photos pending validation meanwhile (P10). */
  | { readonly kind: 'pending-limit-reached' }
  /** 20 photos sent in the last hour (P26). */
  | { readonly kind: 'sending-ceiling-reached' }
  /** More than 10 MiB (413). */
  | { readonly kind: 'too-large' }
  /** A content refused by the API: its code (photo.too-small, photo.credit-not-an-author…). */
  | { readonly kind: 'invalid'; readonly code: string }
  /** The sending was cancelled by the person. */
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'unreachable' }
  | { readonly kind: 'outdated' };

export type ProposePhotoInput<F> = {
  readonly file: F;
  readonly altText: string;
  readonly credit: string;
  readonly rightsConfirmed: boolean;
};

/** Why the API did not give the number of pending photos. */
export type PhotoProposalReadFailure =
  { readonly kind: 'unauthenticated' } | { readonly kind: 'unreachable' } | { readonly kind: 'outdated' };

/** Why the API did not withdraw a photo proposal (P18). */
export type WithdrawalFailure =
  | PhotoProposalReadFailure
  /** Not a pending proposal of the requester (withdrawn already, or someone else's). */
  | { readonly kind: 'not-found' }
  /** Accepted or rejected meanwhile. */
  | { readonly kind: 'already-decided' };

/** Port: the photo proposals in the API (adapter: @acrofunjam/api-client, with the progress of the sending). */
export interface PhotoProposalGateway<F> {
  proposePhoto(
    poseId: string,
    input: ProposePhotoInput<F>,
    options: SendingOptions,
  ): Promise<Result<PhotoProposalOutcome, PhotoProposalFailure>>;
  /** The photos of the requester pending validation, and the maximum (UX-61). */
  countMyPendingPhotoProposals(): Promise<Result<PendingPhotoProposals, PhotoProposalReadFailure>>;
  withdrawPhotoProposal(proposalId: string): Promise<Result<void, WithdrawalFailure>>;
}
