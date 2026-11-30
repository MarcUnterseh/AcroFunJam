using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Contribution;

/// <summary>A pending photo proposal has been withdrawn by its contributor: it is deleted, its file too (story 11, P18, Q321).</summary>
public sealed record PosePhotoProposalWithdrawalRecorded(PosePhotoProposalId ProposalId, ContributorId Contributor, DateTimeOffset OccurredAt) : IDomainEvent;
