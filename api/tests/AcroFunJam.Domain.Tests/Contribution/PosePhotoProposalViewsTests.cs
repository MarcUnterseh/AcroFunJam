using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.Contribution;

/// <summary>
/// A photo proposal in the validation queue (story 11, P12) and in « Mes propositions » (P19, Q319, Q325): its pose under its
/// current name; the preview of the proposal photo while pending, of the published photo once accepted, none otherwise.
/// </summary>
public sealed class PosePhotoProposalViewsTests
{
    private static readonly DateTimeOffset Monday = new(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset Tuesday = Monday.AddDays(1);
    private static readonly Contributor Alice = new(new ContributorId(Guid.NewGuid()), IsValidator: false);
    private static readonly Contributor Bruno = new(new ContributorId(Guid.NewGuid()), IsValidator: true);
    private static readonly Validator BrunoDeciding = new(Bruno.Id.AsValidator(), CanDecide: true);
    private static readonly PoseName Bird = PoseName.Create("Bird").Value!;
    private static readonly PoseName Throne = PoseName.Create("Throne").Value!;

    private static readonly PhotoFile Landscape =
        PhotoFile.Accept(PhotoFormat.Jpeg, PhotoFileSize.Create(2_000_000).Value!, new PhotoDimensions(1600, 1200)).Value!;

    private static PosePhotoProposal Submitted(Contributor contributor, DateTimeOffset at, string credit = "Lea Martin") =>
        PosePhotoProposal.Submit(
            new PosePhotoProposalId(Guid.CreateVersion7()), contributor, new PublishedPoseId(Guid.NewGuid()), posePublished: true, posePhotoCount: 3,
            ProposedPhoto.Create("Bird vue de face", credit).Value!, Landscape,
            RightsConfirmation.ForPhoto(true, contributor.Id.AsConfirmingAccount(), at).Value!, new ContributorPhotoActivity(0, 0), at).Value!;

    // --- Validation queue ---------------------------------------------------------------------

    [Fact]
    public void Of_Should_BeQueuedUnderTheCurrentPoseName_When_PendingPosePhotoProposal()
    {
        var proposal = Submitted(Alice, Tuesday);

        var pending = PendingPosePhotoProposal.Of(proposal, Bird, posePhotoCount: 3);

        pending.QueuedName.ShouldBe(Bird);
        pending.SubmittedAt.ShouldBe(Tuesday);
        pending.PosePhotoCount.ShouldBe(3);
        pending.Proposal.ShouldBe(proposal);
    }

    [Fact]
    public void Compare_Should_PutTheOldestFirst_When_PhotoAndTransitionAreMixed()
    {
        IPendingProposal photo = PendingPosePhotoProposal.Of(Submitted(Alice, Tuesday), Bird, posePhotoCount: 0);
        var transition = TransitionProposal.Rehydrate(
            new TransitionProposalId(Guid.NewGuid()), Alice.Id, TransitionPoses.Create(Guid.NewGuid(), Guid.NewGuid()).Value!,
            ProposedTransition.Create(null, "beginner", "beginner", null).Value!, Monday);
        IPendingProposal throneToBird = PendingTransitionProposal.Of(transition, Throne, Bird);

        PendingProposalOrder.Instance.Compare(throneToBird, photo).ShouldBeLessThan(0);
        PendingProposalOrder.Instance.Compare(photo, throneToBird).ShouldBeGreaterThan(0);
    }

    // --- Mes propositions ---------------------------------------------------------------------

    [Fact]
    public void Of_Should_PreviewTheProposalPhoto_When_Pending()
    {
        var proposal = Submitted(Alice, Tuesday);

        var mine = MyPosePhotoProposal.Of(proposal, Bird, stillPublished: false);

        mine.ShouldSatisfyAllConditions(
            m => m.Id.ShouldBe(proposal.Id),
            m => m.PoseName.ShouldBe(Bird),
            m => m.ListedName.ShouldBe(Bird),
            m => m.Status.ShouldBe(MyProposalStatus.Pending),
            m => m.Photo.ShouldBe(RetainedPhoto.As(proposal.Proposed)),
            m => m.SubmittedAt.ShouldBe(Tuesday),
            m => m.DecidedAt.ShouldBeNull(),
            m => m.Preview.ShouldBe(PhotoPreview.ProposalPhoto),
            m => m.RemovedFromPose.ShouldBeFalse());
    }

    [Fact]
    public void Of_Should_HaveNoPreview_When_Rejected()
    {
        var proposal = Submitted(Alice, Monday);
        var reason = RejectionReason.Create("Floue.").Value!;
        proposal.Reject(BrunoDeciding, reason, Tuesday);

        var mine = MyPosePhotoProposal.Of(proposal, Bird, stillPublished: false);

        mine.Status.ShouldBe(MyProposalStatus.Rejected);
        mine.Reason.ShouldBe(reason);
        mine.DecidedAt.ShouldBe(Tuesday);
        mine.Preview.ShouldBe(PhotoPreview.None);
    }

    [Fact]
    public void Of_Should_PreviewThePublishedPhoto_When_AcceptedAndStillPublished()
    {
        var proposal = Submitted(Alice, Monday);
        proposal.Accept(BrunoDeciding, PhotoAdjustments.Create(null, "Léa Martin").Value!, AdjustmentNote.Create("Un accent.").Value, Tuesday);

        var mine = MyPosePhotoProposal.Of(proposal, Bird, stillPublished: true);

        mine.Status.ShouldBe(MyProposalStatus.AcceptedWithAdjustments);
        mine.Photo.Credit.Value.ShouldBe("Léa Martin");
        mine.Adjustments.ShouldBe([new PhotoCreditAdjustment(proposal.Proposed.Credit, PhotoCredit.Create("Léa Martin").Value!)]);
        mine.Note!.Value.ShouldBe("Un accent.");
        mine.Preview.ShouldBe(PhotoPreview.PublishedPhoto);
        mine.RemovedFromPose.ShouldBeFalse();
    }

    [Fact]
    public void Of_Should_BeRemovedFromPoseWithoutPreview_When_AcceptedAndNoLongerPublished()
    {
        var proposal = Submitted(Alice, Monday);
        proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Tuesday);

        var mine = MyPosePhotoProposal.Of(proposal, Bird, stillPublished: false);

        mine.Status.ShouldBe(MyProposalStatus.Accepted);
        mine.RemovedFromPose.ShouldBeTrue();
        mine.Preview.ShouldBe(PhotoPreview.None);
    }

    [Fact]
    public void Of_Should_BePublishedDirectly_When_ProposedByAValidator()
    {
        var proposal = Submitted(Bruno, Monday);

        var mine = MyPosePhotoProposal.Of(proposal, Bird, stillPublished: true);

        mine.Status.ShouldBe(MyProposalStatus.PublishedDirectly);
        mine.DecidedAt.ShouldBeNull();
        mine.Preview.ShouldBe(PhotoPreview.PublishedPhoto);
    }
}
