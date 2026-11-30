using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Contribution.AcceptPosePhotoProposal;

/// <summary>
/// A validator accepts a photo proposal, possibly adjusting its alternative text and its credit, with a note (story 11, P13, P14): the
/// retained photo is published on its pose.
/// </summary>
public sealed record AcceptPosePhotoProposal(PosePhotoProposalId Proposal, ValidatorId By, PhotoAdjustments Adjustments, AdjustmentNote? Note);

/// <summary>The decided photo proposal: its status, its pose under its current name, and, once accepted, the retained photo.</summary>
public sealed record DecidedPosePhotoProposalDto(
    PosePhotoProposalId Id, ProposalStatus Status, PublishedPoseId Pose, PoseName PoseName, RetainedPhoto? Retained, bool HasAdjustments);
