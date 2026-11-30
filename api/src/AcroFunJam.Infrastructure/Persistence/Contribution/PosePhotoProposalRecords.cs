using System.Diagnostics;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Infrastructure.Persistence.Contribution;

/// <summary>Translation between a <see cref="PosePhotoProposal"/> and its record (ADR 0042).</summary>
internal static class PosePhotoProposalRecords
{
    public const string PendingStatus = "pending";
    private const string AcceptedStatus = "accepted";
    private const string RejectedStatus = "rejected";

    public static PosePhotoProposalRecord ToRecord(PosePhotoProposal proposal)
    {
        var acceptance = proposal.Decision as PosePhotoAcceptance;
        return new PosePhotoProposalRecord
        {
            Id = proposal.Id.Value,
            ContributorId = proposal.Contributor.Value,
            PoseId = proposal.Pose.Value,
            AltText = proposal.Proposed.AltText?.Value,
            Credit = proposal.Proposed.Credit.Value,
            Width = proposal.Dimensions.Width,
            Height = proposal.Dimensions.Height,
            RightsConfirmedAt = proposal.Rights.ConfirmedAt,
            Status = proposal.Status switch
            {
                ProposalStatus.Pending => PendingStatus,
                ProposalStatus.Accepted => AcceptedStatus,
                ProposalStatus.Rejected => RejectedStatus,
                _ => throw new UnreachableException($"Unknown status: {proposal.Status}."),
            },
            SubmittedAt = proposal.SubmittedAt,
            DecidedBy = proposal.Decision?.By.Value,
            DecidedAt = proposal.Decision?.At,
            RejectionReason = (proposal.Decision as Rejection)?.Reason.Value,
            RetainedAltText = acceptance?.Retained.AltText?.Value,
            RetainedCredit = acceptance?.Retained.Credit.Value,
            AdjustmentNote = acceptance?.Note?.Value,
            PublishedDirectly = acceptance?.IsDirectPublication ?? false,
        };
    }

    // Stored data always met the rules when written (and the check constraints keep it coherent): breaking them now is a bug.
    public static PosePhotoProposal ToProposal(PosePhotoProposalRecord record)
    {
        var proposed = ProposedPhoto.Create(record.AltText, record.Credit).Value ?? throw Invalid(record, "proposed photo");
        var contributor = new ContributorId(record.ContributorId);
        ProposalDecision? decision = record.Status switch
        {
            PendingStatus => null,
            AcceptedStatus => AcceptanceOf(record, proposed),
            RejectedStatus => new Rejection(
                new ValidatorId(record.DecidedBy ?? throw Invalid(record, "decider")),
                record.DecidedAt ?? throw Invalid(record, "decision date"),
                RejectionReason.Create(record.RejectionReason).Value ?? throw Invalid(record, "rejection reason")),
            _ => throw Invalid(record, "status"),
        };
        return PosePhotoProposal.Rehydrate(
            new PosePhotoProposalId(record.Id),
            contributor,
            new PublishedPoseId(record.PoseId),
            proposed,
            new PhotoDimensions(record.Width, record.Height),
            new RightsConfirmation(contributor.AsConfirmingAccount(), record.RightsConfirmedAt),
            record.SubmittedAt,
            decision);
    }

    private static PosePhotoAcceptance AcceptanceOf(PosePhotoProposalRecord record, ProposedPhoto proposed)
    {
        var retained = ProposedPhoto.Create(record.RetainedAltText, record.RetainedCredit).Value ?? throw Invalid(record, "retained photo");
        return PosePhotoAcceptance.Restore(
            proposed, RetainedPhoto.As(retained), AdjustmentNote.Create(record.AdjustmentNote).Value,
            new ValidatorId(record.DecidedBy ?? throw Invalid(record, "decider")),
            record.DecidedAt ?? throw Invalid(record, "decision date"), record.PublishedDirectly).Value
            ?? throw Invalid(record, "acceptance");
    }

    private static InvalidOperationException Invalid(PosePhotoProposalRecord record, string what) =>
        new($"Invalid stored {what} of the photo proposal {record.Id}.");
}
