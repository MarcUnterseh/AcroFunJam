using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution.AcceptPosePhotoProposal;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.RejectPosePhotoProposal;

internal sealed class RejectPosePhotoProposalHandler(
    IValidators validators,
    IPosePhotoProposalRepository proposals,
    ICatalogPoses catalogPoses,
    IProposedPhotoStorage storage,
    IUnitOfWork unitOfWork,
    TimeProvider clock) : ICommandHandler<RejectPosePhotoProposal, DecidedPosePhotoProposalDto>
{
    public async Task<Result<DecidedPosePhotoProposalDto>> Handle(RejectPosePhotoProposal command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        var validator = await validators.Find(command.By, ct);
        if (validator is null) return ContributionErrors.UnknownValidator;

        var proposal = await proposals.GetById(command.Proposal, ct);
        if (proposal is null) return ContributionErrors.ProposalNotFound;

        var rejected = proposal.Reject(validator, command.Reason, clock.GetUtcNow());
        if (rejected.IsFailure) return rejected.Error!;
        // Read before saving, so that a failure here leaves the proposal pending.
        var names = await catalogPoses.NamesOf([proposal.Pose], ct);
        if (names.IsFailure) return names.Error!;

        // Nothing is written in the catalog: no reservation, a single save, conditional on the proposal still being pending (ADR 0022).
        proposals.Update(proposal);
        var saved = await unitOfWork.SaveChanges(ct);
        if (saved.IsFailure) return saved.Error!;
        // Q319: the file of a rejected photo is deleted at once, after the commit, at best.
        await storage.Delete(proposal.Id, CancellationToken.None);

        return Result<DecidedPosePhotoProposalDto>.Success(new DecidedPosePhotoProposalDto(
            proposal.Id, proposal.Status, proposal.Pose, names.Value![proposal.Pose], Retained: null, HasAdjustments: false));
    }
}
