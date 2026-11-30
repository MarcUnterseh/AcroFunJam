using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.AcceptPosePhotoProposal;

/// <summary>
/// Accepts a photo proposal (ADR 0042): its sizes are read before the reservation; under the lock of the photos of the pose, the decision
/// is claimed then the photo published by the Catalog, which stays master of the 5 photos (a refusal leaves the proposal pending); the
/// sizes of the proposal are deleted only once the transaction is committed.
/// </summary>
internal sealed class AcceptPosePhotoProposalHandler(
    IValidators validators,
    IPosePhotoProposalRepository proposals,
    ICatalogPoses catalogPoses,
    IPhotoProposalReservation reservation,
    IProposedPhotoStorage storage,
    ICatalogPublisher catalogPublisher,
    IUnitOfWork unitOfWork,
    TimeProvider clock) : ICommandHandler<AcceptPosePhotoProposal, DecidedPosePhotoProposalDto>
{
    public async Task<Result<DecidedPosePhotoProposalDto>> Handle(AcceptPosePhotoProposal command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        var validator = await validators.Find(command.By, ct);
        if (validator is null) return ContributionErrors.UnknownValidator;

        var read = await proposals.GetById(command.Proposal, ct);
        if (read is null) return ContributionErrors.ProposalNotFound;
        // Read outside the lock (slow); a proposal decided already has no size any more, and is refused by the aggregate.
        var renditions = read.Status == ProposalStatus.Pending ? await storage.Read(read.Id, ct) : null;

        var accepted = await reservation.RunForPose(read.Pose, async lockedCt =>
        {
            // Read again inside the reservation: a decision committed meanwhile is seen, and refused as already decided.
            var proposal = await proposals.GetById(command.Proposal, lockedCt);
            if (proposal is null) return ContributionErrors.ProposalNotFound;
            var acceptance = proposal.Accept(validator, command.Adjustments, command.Note, clock.GetUtcNow());
            if (acceptance.IsFailure) return acceptance.Error!;
            // Files lost in the storage: nothing can be published, the validator may still reject the proposal.
            if (renditions is null) return ContributionErrors.ProposedPhotoMissing;
            // Read before saving, so that a failure here leaves the proposal pending.
            var names = await catalogPoses.NamesOf([proposal.Pose], lockedCt);
            if (names.IsFailure) return names.Error!;

            // The decision is claimed before publishing: a concurrent decision fails here as "already decided" (ADR 0022).
            proposals.Update(proposal);
            var saved = await unitOfWork.SaveChanges(lockedCt);
            if (saved.IsFailure) return saved.Error!;

            var published = await catalogPublisher.PublishPhoto(
                proposal.Id, proposal.Pose, acceptance.Value!.Retained, proposal.Dimensions, proposal.Rights, renditions, lockedCt);
            if (published.IsFailure) return published.Error!;

            return Result<DecidedPosePhotoProposalDto>.Success(new DecidedPosePhotoProposalDto(
                proposal.Id, proposal.Status, proposal.Pose, names.Value![proposal.Pose], acceptance.Value.Retained, acceptance.Value.HasAdjustments));
        }, ct);

        // The sizes now live under the photo of the catalog; those of the proposal are deleted after the commit, at best.
        if (accepted.IsSuccess) await storage.Delete(command.Proposal, CancellationToken.None);
        return accepted;
    }
}
