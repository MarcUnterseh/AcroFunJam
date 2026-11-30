using System.Diagnostics;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// A proposal to add one photo to a published pose (story 11, Q313, Q314, ADR 0042): the pose, the texts of the photo, its dimensions
/// once turned upright, the confirmation of the rights given by its contributor, and, once decided, the decision of a validator. Its
/// sizes are stored apart, under the proposal. A withdrawn proposal is deleted: there is no « withdrawn » status (Q321).
/// </summary>
public sealed class PosePhotoProposal : AggregateRoot<PosePhotoProposalId>
{
    /// <summary>
    /// A pose has 5 photos at most: no photo is proposed for a pose that has them (Q316). The Catalog stays master of this maximum,
    /// checked again when the photo is published.
    /// </summary>
    public const int MaxPosePhotos = 5;

    public ContributorId Contributor { get; }

    public PublishedPoseId Pose { get; }

    public ProposedPhoto Proposed { get; }

    public PhotoDimensions Dimensions { get; }

    /// <summary>The confirmation of the rights given by the contributor (Q320): published with the photo.</summary>
    public RightsConfirmation Rights { get; }

    public DateTimeOffset SubmittedAt { get; }

    /// <summary>What a validator decided; none while the proposal is pending.</summary>
    public ProposalDecision? Decision { get; private set; }

    public ProposalStatus Status => Decision switch
    {
        null => ProposalStatus.Pending,
        PosePhotoAcceptance => ProposalStatus.Accepted,
        Rejection => ProposalStatus.Rejected,
        _ => throw new UnreachableException($"Unknown decision: {Decision.GetType().Name}."),
    };

    private PosePhotoProposal(
        PosePhotoProposalId id, ContributorId contributor, PublishedPoseId pose, ProposedPhoto proposed, PhotoDimensions dimensions,
        RightsConfirmation rights, DateTimeOffset submittedAt) : base(id)
    {
        Contributor = contributor;
        Pose = pose;
        Proposed = proposed;
        Dimensions = dimensions;
        Rights = rights;
        SubmittedAt = submittedAt;
    }

    /// <summary>
    /// Why a photo may not be proposed, if so (P4, P8, P10, P26): a pose not published, then a pose with its 5 photos (the pending
    /// proposals do not count, Q316), then the limits of the contributor. The use case asks before processing the file, to refuse
    /// early; <see cref="Submit"/> decides again under the reservation.
    /// </summary>
    public static Error? CannotBeSubmitted(bool posePublished, int posePhotoCount, ContributorPhotoActivity activity)
    {
        if (!posePublished) return ContributionErrors.PoseNotFound;
        if (posePhotoCount >= MaxPosePhotos) return ContributionErrors.PosePhotoLimitReached;
        return PhotoProposalLimits.RefusalFor(activity);
    }

    /// <summary>
    /// Whether the pose is published and how many photos it has are read in the catalog by the caller; the activity of the contributor
    /// among the photo proposals. A validator's (or administrator's) proposal is published directly (P3, ADR 0023). The confirmation
    /// of the rights must be the contributor's own (Q320): another account's is a bug.
    /// </summary>
    public static Result<PosePhotoProposal> Submit(
        PosePhotoProposalId id, Contributor contributor, PublishedPoseId pose, bool posePublished, int posePhotoCount, ProposedPhoto proposed,
        PhotoFile file, RightsConfirmation rights, ContributorPhotoActivity activity, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(contributor);
        ArgumentNullException.ThrowIfNull(proposed);
        ArgumentNullException.ThrowIfNull(file);
        ArgumentNullException.ThrowIfNull(rights);
        // Q320: the confirmation published with the photo is the one its contributor gave, never another account's.
        if (rights.ConfirmedBy != contributor.Id.AsConfirmingAccount())
            throw new ArgumentException("The rights must be confirmed by the contributor of the photo.", nameof(rights));
        if (CannotBeSubmitted(posePublished, posePhotoCount, activity) is { } refusal) return refusal;

        var proposal = new PosePhotoProposal(id, contributor.Id, pose, proposed, file.Dimensions, rights, now);
        proposal.Raise(new PosePhotoProposed(id, contributor.Id, pose, now));
        if (contributor.IsValidator) proposal.Record(PosePhotoAcceptance.DirectPublication(proposed, contributor.Id, now));
        return Result<PosePhotoProposal>.Success(proposal);
    }

    /// <summary>
    /// Restores a proposal loaded from storage, with its decision if any, without raising any event. A direct publication must be
    /// exactly the one its submission recorded (ADR 0023): otherwise the stored data is corrupt, a bug.
    /// </summary>
    public static PosePhotoProposal Rehydrate(
        PosePhotoProposalId id, ContributorId contributor, PublishedPoseId pose, ProposedPhoto proposed, PhotoDimensions dimensions,
        RightsConfirmation rights, DateTimeOffset submittedAt, ProposalDecision? decision = null)
    {
        ArgumentNullException.ThrowIfNull(proposed);
        if (decision is PosePhotoAcceptance { IsDirectPublication: true } published
            && published != PosePhotoAcceptance.DirectPublication(proposed, contributor, submittedAt))
            throw new InvalidOperationException($"Incoherent direct publication of the photo proposal {id.Value}.");

        return new PosePhotoProposal(id, contributor, pose, proposed, dimensions, rights, submittedAt) { Decision = decision };
    }

    /// <summary>Whether this validator is the person who submitted the proposal (« toi » in the validation queue).</summary>
    public bool WasSubmittedBy(ValidatorId validator) => Contributor.AsValidator() == validator;

    /// <summary>
    /// Q318: the photo of a pending proposal is presented only to its contributor and to the people who may decide on it; once decided,
    /// to nobody here (rejected: its file is deleted; accepted: it is the published photo).
    /// </summary>
    public bool IsPhotoVisibleTo(PhotoViewer? viewer) =>
        Decision is null && viewer is not null && (viewer.Account == Contributor || viewer.CanDecide);

    /// <summary>A validator accepts the photo, possibly adjusting its texts and explaining it by a note (P13, P14).</summary>
    public Result<PosePhotoAcceptance> Accept(Validator by, PhotoAdjustments adjustments, AdjustmentNote? note, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(adjustments);
        if (DecisionRules.CannotBeDecided(by, Decision) is { } refusal) return refusal;
        var acceptance = PosePhotoAcceptance.Of(Proposed, Proposed.Retain(adjustments), note, by.Id, now);
        if (acceptance.IsFailure) return acceptance;

        Record(acceptance.Value!);
        return acceptance;
    }

    /// <summary>A validator rejects the photo, with a reason for its contributor: nothing is published (P16).</summary>
    public Result<Rejection> Reject(Validator by, RejectionReason reason, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(reason);
        if (DecisionRules.CannotBeDecided(by, Decision) is { } refusal) return refusal;

        var rejection = new Rejection(by.Id, now, reason);
        Decision = rejection;
        Raise(new PosePhotoProposalRejected(Id, by.Id, reason, now));
        return Result<Rejection>.Success(rejection);
    }

    /// <summary>
    /// Its contributor withdraws the proposal while it is pending (P18, Q321): another account does not find it; once decided, it can
    /// no longer be withdrawn.
    /// </summary>
    public Result<bool> Withdraw(ContributorId by, DateTimeOffset now)
    {
        if (by != Contributor) return ContributionErrors.ProposalNotFound;
        if (Decision is not null) return ContributionErrors.ProposalAlreadyDecided;

        Raise(new PosePhotoProposalWithdrawalRecorded(Id, Contributor, now));
        return Result<bool>.Success(true);
    }

    private void Record(PosePhotoAcceptance acceptance)
    {
        Decision = acceptance;
        Raise(new PosePhotoProposalAccepted(Id, acceptance.By, acceptance.HasAdjustments, acceptance.At));
    }
}
