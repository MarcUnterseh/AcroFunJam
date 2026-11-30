using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Infrastructure.Persistence.Contribution;

/// <summary>The concurrency conflicts of the contribution schema and the business error each one means (ADR 0022).</summary>
public static class ContributionConcurrencyConflicts
{
    public static readonly ConcurrencyConflictError PoseProposalDecided =
        new(typeof(PoseProposalRecord), ContributionErrors.ProposalAlreadyDecided);

    public static readonly ConcurrencyConflictError PoseRevisionProposalDecided =
        new(typeof(PoseRevisionProposalRecord), ContributionErrors.ProposalAlreadyDecided);

    public static readonly ConcurrencyConflictError TransitionProposalDecided =
        new(typeof(TransitionProposalRecord), ContributionErrors.ProposalAlreadyDecided);

    /// <summary>A photo proposal decided or withdrawn meanwhile (story 11, ADR 0042).</summary>
    public static readonly ConcurrencyConflictError PosePhotoProposalDecided =
        new(typeof(PosePhotoProposalRecord), ContributionErrors.ProposalAlreadyDecided);
}
