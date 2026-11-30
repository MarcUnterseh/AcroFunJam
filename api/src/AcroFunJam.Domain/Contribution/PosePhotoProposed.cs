using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Contribution;

/// <summary>A photo of a pose has been proposed (story 11, P1).</summary>
public sealed record PosePhotoProposed(PosePhotoProposalId ProposalId, ContributorId Contributor, PublishedPoseId Pose, DateTimeOffset OccurredAt)
    : IDomainEvent;
