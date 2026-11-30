using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// A photo proposal as the validation queue presents it (story 11, P12): known by the current name of its pose, read in the catalog,
/// with the number of photos the pose has now, so that the validator knows whether a place is left.
/// </summary>
public sealed record PendingPosePhotoProposal : IPendingProposal
{
    public PosePhotoProposal Proposal { get; }

    public PoseName PoseName { get; }

    public int PosePhotoCount { get; }

    public DateTimeOffset SubmittedAt => Proposal.SubmittedAt;

    public PoseName QueuedName => PoseName;

    private PendingPosePhotoProposal(PosePhotoProposal proposal, PoseName poseName, int posePhotoCount)
    {
        Proposal = proposal;
        PoseName = poseName;
        PosePhotoCount = posePhotoCount;
    }

    public static PendingPosePhotoProposal Of(PosePhotoProposal proposal, PoseName poseName, int posePhotoCount)
    {
        ArgumentNullException.ThrowIfNull(proposal);
        ArgumentNullException.ThrowIfNull(poseName);
        return new PendingPosePhotoProposal(proposal, poseName, posePhotoCount);
    }
}
