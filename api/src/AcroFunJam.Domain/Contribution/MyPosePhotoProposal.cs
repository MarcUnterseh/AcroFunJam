using System.Diagnostics;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// One of their photo proposals, as its contributor sees it (« Mes propositions », story 11, P19): its pose under its current name, the
/// retained texts once accepted (the proposed ones otherwise), and which image previews it (Q325). Deliberately without any member
/// designating the validator who decided (ADR 0023).
/// </summary>
public sealed record MyPosePhotoProposal : IMyProposal
{
    public required PosePhotoProposalId Id { get; init; }

    public required PublishedPoseId Pose { get; init; }

    public required PoseName PoseName { get; init; }

    /// <summary>The presented texts: the retained ones once accepted by a validator; the proposed ones otherwise.</summary>
    public required RetainedPhoto Photo { get; init; }

    public required PhotoDimensions Dimensions { get; init; }

    public required MyProposalStatus Status { get; init; }

    public required DateTimeOffset SubmittedAt { get; init; }

    /// <summary>Once accepted or rejected; none while pending, nor for a direct publication.</summary>
    public DateTimeOffset? DecidedAt { get; init; }

    /// <summary>Each adjusted text, in the order of the form; empty unless accepted with adjustments.</summary>
    public IReadOnlyList<PhotoFieldAdjustment> Adjustments { get; init; } = [];

    public AdjustmentNote? Note { get; init; }

    public RejectionReason? Reason { get; init; }

    public required PhotoPreview Preview { get; init; }

    /// <summary>Accepted (or published directly), then removed from the pose by a validator since (story 10).</summary>
    public bool RemovedFromPose { get; init; }

    public PoseName ListedName => PoseName;

    public Guid Identifier => Id.Value;

    private MyPosePhotoProposal()
    {
    }

    /// <param name="stillPublished">For an accepted proposal, whether the photo published from it is still on the pose (read in the catalog).</param>
    public static MyPosePhotoProposal Of(PosePhotoProposal proposal, PoseName poseName, bool stillPublished)
    {
        ArgumentNullException.ThrowIfNull(proposal);
        return proposal.Decision switch
        {
            null => Presented(proposal, poseName, MyProposalStatus.Pending, RetainedPhoto.As(proposal.Proposed), PhotoPreview.ProposalPhoto),
            Rejection rejection => Presented(proposal, poseName, MyProposalStatus.Rejected, RetainedPhoto.As(proposal.Proposed), PhotoPreview.None) with
            {
                DecidedAt = rejection.At,
                Reason = rejection.Reason,
            },
            PosePhotoAcceptance { IsDirectPublication: true } acceptance =>
                Published(proposal, poseName, MyProposalStatus.PublishedDirectly, acceptance, stillPublished),
            PosePhotoAcceptance acceptance => Published(
                    proposal, poseName, acceptance.HasAdjustments ? MyProposalStatus.AcceptedWithAdjustments : MyProposalStatus.Accepted, acceptance,
                    stillPublished) with
            {
                DecidedAt = acceptance.At,
                Adjustments = acceptance.Retained.AdjustmentsFrom(proposal.Proposed),
                Note = acceptance.Note,
            },
            _ => throw new UnreachableException($"Unknown decision: {proposal.Decision.GetType().Name}."),
        };
    }

    private static MyPosePhotoProposal Published(
        PosePhotoProposal proposal, PoseName poseName, MyProposalStatus status, PosePhotoAcceptance acceptance, bool stillPublished) =>
        Presented(proposal, poseName, status, acceptance.Retained, stillPublished ? PhotoPreview.PublishedPhoto : PhotoPreview.None) with
        {
            RemovedFromPose = !stillPublished,
        };

    private static MyPosePhotoProposal Presented(
        PosePhotoProposal proposal, PoseName poseName, MyProposalStatus status, RetainedPhoto photo, PhotoPreview preview) => new()
    {
        Id = proposal.Id,
        Pose = proposal.Pose,
        PoseName = poseName,
        Photo = photo,
        Dimensions = proposal.Dimensions,
        Status = status,
        SubmittedAt = proposal.SubmittedAt,
        Preview = preview,
    };
}

/// <summary>Which image previews a photo proposal in « Mes propositions » (Q325).</summary>
public enum PhotoPreview
{
    /// <summary>No image: rejected (its file is deleted, Q319), or removed from the pose since.</summary>
    None,

    /// <summary>The photo of the proposal, while pending.</summary>
    ProposalPhoto,

    /// <summary>The photo published from the proposal, while it is on the pose.</summary>
    PublishedPhoto,
}
