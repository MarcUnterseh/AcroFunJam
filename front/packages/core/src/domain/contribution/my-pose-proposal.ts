import type { AdjustmentNote } from './adjustment-note';
import type { PoseAdjustment } from './pose-adjustment';
import type { PoseName } from '../shared-kernel/pose-name';
import type { PoseContent } from './pose-proposal';
import type { PhotoSources } from '../shared-kernel/photo';
import type { PhotoAdjustment, PhotoPose, ProposedPhoto } from './photo-proposal';
import type { PoseValueChange } from './pose-revision';
import type { RejectionReason } from './rejection-reason';
import type { TransitionAdjustment } from './transition-adjustment';
import type { TransitionContent, TransitionPose } from './transition-proposal';

/**
 * What became of a proposal, for its contributor (glossary « Statut pour le contributeur », ADR 0023): never who
 * decided. "unknown": a status the site cannot read (an API newer than the site).
 */
export type MyProposalStatus<A = PoseAdjustment> =
  | { readonly kind: 'pending' }
  | { readonly kind: 'accepted'; readonly decidedAt: Date }
  | {
      readonly kind: 'accepted-with-adjustments';
      readonly decidedAt: Date;
      /** The adjusted fields only, in the order of the form: proposed → retained. */
      readonly adjustments: readonly A[];
      readonly message: AdjustmentNote | null;
    }
  | { readonly kind: 'rejected'; readonly decidedAt: Date; readonly reason: RejectionReason }
  /** Proposed by a validator or an administrator: published at once, without a decision date. */
  | { readonly kind: 'published-directly' }
  | { readonly kind: 'unknown' };

/**
 * A pose proposal of the requester, as « Mes propositions » presents it (glossary « Mes propositions »). The
 * presented pose is the retained one once accepted (the pose of the catalog), the proposed one otherwise.
 */
export type MyPoseProposal = {
  readonly kind: 'pose-proposal';
  readonly id: string;
  readonly pose: PoseContent;
  readonly submittedAt: Date;
  readonly status: MyProposalStatus;
};

/**
 * A revision proposal of the requester (story 6, ADR 0027): the pose by its name when proposed, and what changes in
 * it, before → after (« valeur d'avant », frozen when proposed → the retained value once accepted, the proposed one
 * otherwise), the changed fields only, in the order of the form.
 */
export type MyPoseRevision = {
  readonly kind: 'pose-revision';
  readonly id: string;
  readonly poseName: PoseName;
  readonly submittedAt: Date;
  readonly status: MyProposalStatus;
  readonly changes: readonly PoseValueChange[];
};

/**
 * A transition proposal of the requester (story 7, ADR 0030): its poses under their current names, and the transition,
 * retained once accepted, proposed otherwise; its adjustments are those of a transition (name, difficulties,
 * description).
 */
export type MyTransitionProposal = {
  readonly kind: 'transition-proposal';
  readonly id: string;
  readonly fromPose: TransitionPose;
  readonly toPose: TransitionPose;
  readonly transition: TransitionContent;
  readonly submittedAt: Date;
  readonly status: MyProposalStatus<TransitionAdjustment>;
};

/**
 * A photo proposal of the requester (story 11, P19): the pose under its current name, and the photo, retained once
 * accepted, proposed otherwise; its adjustments are those of a photo (alternative text, credit).
 */
export type MyPosePhotoProposal = {
  readonly kind: 'pose-photo-proposal';
  readonly id: string;
  readonly pose: PhotoPose;
  readonly photo: ProposedPhoto;
  readonly submittedAt: Date;
  readonly status: MyProposalStatus<PhotoAdjustment>;
  /**
   * The sizes of the photo to recognise it: the proposed photo while pending, the published one once accepted; null
   * when rejected (deleted) or no longer presented on the page of the pose.
   */
  readonly preview: PhotoSources | null;
  /** Accepted, then removed from the pose since by a validator. */
  readonly removedFromPose: boolean;
};

/** An item of « Mes propositions »: poses, revisions, transitions and photos, mixed, the most recent first. */
export type MyProposal = MyPoseProposal | MyPoseRevision | MyTransitionProposal | MyPosePhotoProposal;
