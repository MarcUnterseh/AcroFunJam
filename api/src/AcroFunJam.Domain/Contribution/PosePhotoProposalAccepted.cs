using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Contribution;

/// <summary>A photo proposal has been accepted, its retained photo published (story 11, P13).</summary>
public sealed record PosePhotoProposalAccepted(PosePhotoProposalId ProposalId, ValidatorId By, bool HasAdjustments, DateTimeOffset OccurredAt)
    : IDomainEvent;
