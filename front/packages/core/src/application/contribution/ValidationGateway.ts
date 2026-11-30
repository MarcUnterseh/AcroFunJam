import type { Result } from '../../domain/common/result';
import type { AdjustmentNote } from '../../domain/contribution/adjustment-note';
import type { PoseAdjustment } from '../../domain/contribution/pose-adjustment';
import type { PoseContent, ValidPoseProposal } from '../../domain/contribution/pose-proposal';
import type { PoseValueChange } from '../../domain/contribution/pose-revision';
import type { RejectionReason } from '../../domain/contribution/rejection-reason';
import type { RevisionMessage } from '../../domain/contribution/revision-message';
import type { TransitionAdjustment } from '../../domain/contribution/transition-adjustment';
import type { TransitionContent, TransitionPose } from '../../domain/contribution/transition-proposal';
import type { ChoosableTag } from '../../domain/shared-kernel/tags';
import type { PhotoSources } from '../../domain/shared-kernel/photo';
import type { PhotoAdjustment, PhotoPose, ProposedPhoto } from '../../domain/contribution/photo-proposal';
import type { TransitionPlaceTaken } from './TransitionProposalGateway';

/** Who made a proposal: their address (null if the account no longer exists), and whether it is the requester. */
export type ProposalContributor = { readonly email: string | null; readonly isYou: boolean };

/** A pose proposal pending validation, as the validation queue presents it (glossary « File de validation »). */
export type PendingPoseProposal = {
  readonly kind: 'pose-proposal';
  readonly id: string;
  /** The proposed pose (its name is normalised). */
  readonly pose: ValidPoseProposal;
  readonly contributor: ProposalContributor;
  readonly submittedAt: Date;
};

/** A revision proposal pending validation (story 6, ADR 0027): the pose as it is, and what would change. */
export type PendingPoseRevision = {
  readonly kind: 'pose-revision';
  readonly id: string;
  /** The published pose, with its current values. */
  readonly pose: PoseContent & { readonly id: string };
  /** The changed fields only, in the order of the form: current → proposed. */
  readonly changes: readonly PoseValueChange[];
  readonly message: RevisionMessage | null;
  readonly contributor: ProposalContributor;
  readonly submittedAt: Date;
};

/**
 * A transition proposal pending validation (story 7, ADR 0030): its poses under their current names, and the proposed
 * transition.
 */
export type PendingTransitionProposal = {
  readonly kind: 'transition-proposal';
  readonly id: string;
  readonly fromPose: TransitionPose;
  readonly toPose: TransitionPose;
  readonly transition: TransitionContent;
  readonly contributor: ProposalContributor;
  readonly submittedAt: Date;
};

/**
 * A photo proposal pending validation (story 11, ADR 0042): its pose under its current name and how many photos it
 * has (published only, P9), the proposed photo, and its sizes, shown to the validators only (P11).
 */
export type PendingPosePhotoProposal = {
  readonly kind: 'pose-photo-proposal';
  readonly id: string;
  readonly pose: PhotoPose;
  readonly photoCount: number;
  readonly photo: ProposedPhoto;
  readonly preview: PhotoSources;
  readonly contributor: ProposalContributor;
  readonly submittedAt: Date;
};

/** A proposal about a pose: a pose proposal or a revision, accepted with the adjustments of a pose. */
export type PendingPoseOrRevision = PendingPoseProposal | PendingPoseRevision;

/** An item of the validation queue: poses, revisions, transitions and photos, mixed, the oldest first. */
export type PendingProposal = PendingPoseOrRevision | PendingTransitionProposal | PendingPosePhotoProposal;

/** Which proposal a decision is about: the API decides each kind at its own address. */
export type ProposalReference = Pick<PendingProposal, 'kind' | 'id'>;

/** What the validator sends to accept a proposal: the adjusted values only, and the optional note. */
export type Acceptance = {
  readonly adjustments: readonly PoseAdjustment[];
  readonly note: AdjustmentNote | null;
};

/** The pose published by an acceptance, as stated by the API: its retained name, and whether it was adjusted. */
export type AcceptanceOutcome = { readonly name: string; readonly adjusted: boolean };

/** What the validator sends to accept a transition: the adjusted values only, and the optional note. */
export type TransitionAcceptance = {
  readonly adjustments: readonly TransitionAdjustment[];
  readonly note: AdjustmentNote | null;
};

/** The transition published by an acceptance, as stated by the API: its poses, its retained name, whether adjusted. */
export type TransitionAcceptanceOutcome = {
  readonly name: string | null;
  readonly fromPose: TransitionPose;
  readonly toPose: TransitionPose;
  readonly adjusted: boolean;
};

/** What the validator sends to accept a photo (story 11): the adjusted texts only, and the optional note. */
export type PhotoAcceptance = {
  readonly adjustments: readonly PhotoAdjustment[];
  readonly note: AdjustmentNote | null;
};

/** The photo published by an acceptance, as stated by the API: its pose, and whether it was adjusted. */
export type PhotoAcceptanceOutcome = { readonly pose: PhotoPose; readonly adjusted: boolean };

/** Why the API refused to show the queue or to decide, whatever the proposal. */
export type AccessFailure =
  /** Visitor, expired session or deleted account (401, ADR 0018). */
  | { readonly kind: 'unauthenticated' }
  /** Signed in, without the capability "validate-proposals" (403): the role was withdrawn meanwhile. */
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'unreachable' }
  /** A refusal the site does not know (unknown code): the site must be reloaded to be up to date. */
  | { readonly kind: 'outdated' };

/** Why the API did not record a decision. */
export type DecisionFailure =
  | AccessFailure
  /** Already accepted or rejected, by someone else or by the same validator (glossary « Proposition traitée »). */
  | { readonly kind: 'already-decided' }
  | { readonly kind: 'not-found' }
  /** The retained name is taken (ADR 0017): by a published pose, or by another pending proposal. */
  | { readonly kind: 'name-already-in-catalog' }
  | { readonly kind: 'name-already-pending' }
  /** A revision whose retained values would leave the pose as it is (story 6, R15). */
  | { readonly kind: 'retained-revision-changes-nothing' }
  /** The pose of a revision changed since it was proposed (story 6, safety net of the API). */
  | { readonly kind: 'pose-changed' }
  /** The retained name of a transition, or its place without a name, is taken between its poses (story 7). */
  | { readonly kind: TransitionPlaceTaken }
  /** A pose of the transition left the catalog meanwhile (story 7): it can only be rejected. */
  | { readonly kind: 'transition-pose-not-found' }
  /** Retained tags left the list of tags meanwhile (story 8, ADR 0034). */
  | { readonly kind: 'tags-not-in-list' }
  /** The pose of a photo reached 5 photos meanwhile (story 11, P15): a photo must be removed first. */
  | { readonly kind: 'pose-photo-limit-reached' }
  /** The files of a pending photo are lost (story 11): it cannot be published, only rejected. */
  | { readonly kind: 'proposed-photo-missing' };

/** Port: the validation of proposals by the Contribution API (implemented by @acrofunjam/api-client). */
export interface ValidationGateway {
  getValidationQueue(): Promise<Result<readonly PendingProposal[], AccessFailure>>;
  countPendingProposals(): Promise<Result<number, AccessFailure>>;
  acceptProposal(
    proposal: ProposalReference,
    acceptance: Acceptance,
  ): Promise<Result<AcceptanceOutcome, DecisionFailure>>;
  /** Story 7: a transition is accepted at its own address, with the adjustments of a transition. */
  acceptTransitionProposal(
    proposal: ProposalReference,
    acceptance: TransitionAcceptance,
  ): Promise<Result<TransitionAcceptanceOutcome, DecisionFailure>>;
  /** Story 11: a photo is accepted at its own address, with the adjustments of a photo. */
  acceptPhotoProposal(
    proposal: ProposalReference,
    acceptance: PhotoAcceptance,
  ): Promise<Result<PhotoAcceptanceOutcome, DecisionFailure>>;
  rejectProposal(
    proposal: ProposalReference,
    reason: RejectionReason,
  ): Promise<Result<void, DecisionFailure>>;
  /** Story 8: the tags of the list, in catalog order, to adjust those of a transition. */
  listTags(): Promise<Result<readonly ChoosableTag[], AccessFailure>>;
}
