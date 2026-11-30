using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Contribution;

/// <summary>A photo proposal has been rejected, with a reason; its file is deleted (story 11, P16, Q319).</summary>
public sealed record PosePhotoProposalRejected(PosePhotoProposalId ProposalId, ValidatorId By, RejectionReason Reason, DateTimeOffset OccurredAt)
    : IDomainEvent;
