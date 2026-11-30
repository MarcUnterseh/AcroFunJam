using AcroFunJam.Application.Common;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Contribution.ProposePosePhoto;

/// <summary>
/// Proposes a photo (ADR 0042): the texts, the confirmation and the weight are checked first; the pose and the limits are asked to the
/// aggregate before processing, to refuse early; the file is processed outside the reservation; then, under the reservation of the
/// contributor and of the photos of the pose, the aggregate decides again. A pending proposal stores its sizes under the proposal, a
/// direct publication hands them to the Catalog. The stored sizes are deleted if the proposal is not saved in the end.
/// </summary>
internal sealed class ProposePosePhotoHandler(
    IContributors contributors,
    ICatalogPoses catalogPoses,
    ICatalogPhotos catalogPhotos,
    IPosePhotoProposalRepository proposals,
    IPhotoSendingLog sendings,
    IPhotoProposalReservation reservation,
    IPhotoProcessor processor,
    IProposedPhotoStorage storage,
    ICatalogPublisher catalogPublisher,
    IUnitOfWork unitOfWork,
    TimeProvider clock) : ICommandHandler<ProposePosePhoto, PosePhotoProposalDto>
{
    public async Task<Result<PosePhotoProposalDto>> Handle(ProposePosePhoto command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        var now = clock.GetUtcNow();
        var contributor = await contributors.Find(command.Contributor, ct);
        if (contributor is null) return ContributionErrors.UnknownContributor;

        var proposed = ProposedPhoto.Create(command.AltText, command.Credit);
        if (proposed.IsFailure) return proposed.Error!;
        var rights = RightsConfirmation.ForPhoto(command.RightsConfirmed, contributor.Id.AsConfirmingAccount(), now);
        if (rights.IsFailure) return rights.Error!;
        var size = PhotoFileSize.Create(command.Content.Length);
        if (size.IsFailure) return size.Error!;

        // Refused early, before the slow processing; the aggregate decides again under the reservation.
        var facts = await Facts(contributor.Id, command.Pose, now, ct);
        if (facts.IsFailure) return facts.Error!;
        if (PosePhotoProposal.CannotBeSubmitted(facts.Value!.PoseName is not null, facts.Value.PhotoCount, facts.Value.Activity) is { } refusal)
            return refusal;

        var probe = await processor.Probe(command.Content, ct);
        var file = PhotoFile.Accept(probe.Format, size.Value!, probe.Dimensions);
        if (file.IsFailure) return file.Error!;
        var renditions = await processor.Render(command.Content, ct);
        if (renditions.IsFailure) return renditions.Error!;

        var id = new PosePhotoProposalId(Guid.CreateVersion7());
        var stored = false;
        Result<PosePhotoProposalDto> submitted;
        try
        {
            submitted = await reservation.Run(contributor.Id, command.Pose, async lockedCt =>
            {
                var locked = await Facts(contributor.Id, command.Pose, now, lockedCt);
                if (locked.IsFailure) return locked.Error!;
                var (poseName, photoCount, activity) = locked.Value!;
                var proposal = PosePhotoProposal.Submit(
                    id, contributor, command.Pose, poseName is not null, photoCount, proposed.Value!, file.Value!, rights.Value!, activity, now);
                if (proposal.IsFailure) return proposal.Error!;

                if (proposal.Value!.Decision is PosePhotoAcceptance acceptance)
                {
                    // Direct publication, in the same transaction (P3): if the Catalog refuses, nothing is saved.
                    var published = await catalogPublisher.PublishPhoto(
                        id, command.Pose, acceptance.Retained, proposal.Value.Dimensions, proposal.Value.Rights, renditions.Value!, lockedCt);
                    if (published.IsFailure) return published.Error!;
                }
                else
                {
                    stored = true;
                    await storage.Store(id, renditions.Value!, lockedCt);
                }

                proposals.Add(proposal.Value);
                await sendings.Record(contributor.Id, now, lockedCt);
                var saved = await unitOfWork.SaveChanges(lockedCt);
                if (saved.IsFailure) return saved.Error!;
                return Result<PosePhotoProposalDto>.Success(new PosePhotoProposalDto(
                    id, proposal.Value.Status, command.Pose, poseName!, proposal.Value.Proposed, proposal.Value.Dimensions));
            }, ct);
        }
        catch
        {
            // Whatever failed (storage, lock, database, cancellation), no stored size is left behind.
            if (stored) await storage.Delete(id, CancellationToken.None);
            throw;
        }

        if (submitted.IsFailure && stored) await storage.Delete(id, CancellationToken.None);
        return submitted;
    }

    /// <summary>The name of the pose (none when it is not published), how many photos it has, and the activity of the contributor.</summary>
    private async Task<Result<(PoseName? PoseName, int PhotoCount, ContributorPhotoActivity Activity)>> Facts(
        ContributorId contributor, PublishedPoseId pose, DateTimeOffset now, CancellationToken ct)
    {
        var names = await catalogPoses.NamesOf([pose], ct);
        if (names.IsFailure) return names.Error!;
        var counts = await catalogPhotos.CountsOf([pose], ct);
        if (counts.IsFailure) return counts.Error!;
        var activity = new ContributorPhotoActivity(
            await proposals.CountPendingOf(contributor, ct), await sendings.CountSince(contributor, now - PhotoProposalLimits.SendingWindow, ct));
        return Result<(PoseName?, int, ContributorPhotoActivity)>.Success(
            (names.Value!.GetValueOrDefault(pose), counts.Value!.GetValueOrDefault(pose), activity));
    }
}
