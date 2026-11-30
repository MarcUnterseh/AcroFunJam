using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.WithdrawPosePhotoProposal;

/// <summary>
/// The proposal is deleted only if it is still pending in storage (a decision committed meanwhile is « already decided »); the sending
/// stays in the log (Q327); the file is deleted after the commit, at best.
/// </summary>
internal sealed class WithdrawPosePhotoProposalHandler(
    IPosePhotoProposalRepository proposals, IProposedPhotoStorage storage, IUnitOfWork unitOfWork, TimeProvider clock)
    : ICommandHandler<WithdrawPosePhotoProposal, PosePhotoProposalId>
{
    public async Task<Result<PosePhotoProposalId>> Handle(WithdrawPosePhotoProposal command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        var proposal = await proposals.GetById(command.Proposal, ct);
        if (proposal is null) return ContributionErrors.ProposalNotFound;

        var withdrawn = proposal.Withdraw(command.By, clock.GetUtcNow());
        if (withdrawn.IsFailure) return withdrawn.Error!;

        proposals.Remove(proposal);
        var saved = await unitOfWork.SaveChanges(ct);
        if (saved.IsFailure) return saved.Error!;
        await storage.Delete(proposal.Id, CancellationToken.None);
        return Result<PosePhotoProposalId>.Success(proposal.Id);
    }
}
