using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution;

/// <summary>Port: stores the photo proposals (saved by <see cref="Common.IUnitOfWork"/>, story 11, ADR 0042).</summary>
public interface IPosePhotoProposalRepository
{
    void Add(PosePhotoProposal proposal);

    /// <summary>Saves the decision on a proposal, only if it is still pending in storage (ADR 0022).</summary>
    void Update(PosePhotoProposal proposal);

    /// <summary>Deletes a withdrawn proposal, only if it is still pending in storage (Q321).</summary>
    void Remove(PosePhotoProposal proposal);

    Task<PosePhotoProposal?> GetById(PosePhotoProposalId id, CancellationToken ct);

    /// <summary>How many photo proposals of this contributor are pending (Q317).</summary>
    Task<int> CountPendingOf(ContributorId contributor, CancellationToken ct);
}

/// <summary>Port: reads the photo proposals for the validation queue and « Mes propositions » (story 11, ADR 0027).</summary>
public interface IPosePhotoProposalsReader
{
    /// <returns>The pending photo proposals, in no particular order.</returns>
    Task<IReadOnlyList<PosePhotoProposal>> ListPending(CancellationToken ct);

    Task<int> CountPending(CancellationToken ct);

    /// <returns>Every photo proposal submitted by this contributor, whatever its status, in no particular order.</returns>
    Task<IReadOnlyList<PosePhotoProposal>> ListSubmittedBy(ContributorId contributor, CancellationToken ct);
}
