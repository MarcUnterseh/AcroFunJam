using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Contribution.CountPendingPoseProposals;
using AcroFunJam.Application.Contribution.GetMyProposals;
using AcroFunJam.Application.Contribution.GetPendingPoseProposals;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Contribution;

/// <summary>
/// The photo proposals in the validation queue (story 11, P12, P20) and in « Mes propositions » (P19): heterogeneous lists (ADR 0027),
/// the pose under its current name.
/// </summary>
public sealed class PhotoProposalQueueAndMyProposalsTests
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 12, 0, 0, TimeSpan.Zero);
    private static readonly Contributor Alice = new(new ContributorId(Guid.NewGuid()), IsValidator: false);
    private static readonly Validator Bruno = new(new ValidatorId(Guid.NewGuid()), CanDecide: true);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly PublishedPose _bird = APublishedPoseNamed.Of("Bird");
    private readonly FakeCatalogPhotos _catalogPhotos = new();

    private PosePhotoProposal AProposalOfBird(DateTimeOffset at) =>
        PosePhotoProposal.Submit(
            new PosePhotoProposalId(Guid.CreateVersion7()), Alice, _bird.Id, posePublished: true, posePhotoCount: 0,
            ProposedPhoto.Create("Bird vue de face", "Léa Martin").Value!,
            PhotoFile.Accept(PhotoFormat.Jpeg, PhotoFileSize.Create(2_000_000).Value!, new PhotoDimensions(1600, 1200)).Value!,
            RightsConfirmation.ForPhoto(true, Alice.Id.AsConfirmingAccount(), at).Value!, new ContributorPhotoActivity(0, 0), at).Value!;

    private GetPendingPoseProposalsHandler Queue(FakePosePhotoProposalRepository photos, FakeContributorEmails emails) => new(
        new FakePendingPoseProposalsReader(), new FakePendingPoseRevisionsReader(), emails, new FakePendingTransitionProposalsReader(),
        new FakeCatalogPoses(_bird), photos, _catalogPhotos, new FakeProposedPhotoAddresses());

    [Fact]
    public async Task Handle_Should_IncludePhotoProposalsWithCurrentPoseNameAndPhotoCount_When_QueueRead()
    {
        var proposal = AProposalOfBird(Monday);
        _catalogPhotos.Counts[_bird.Id] = 3;

        var queue = (await Queue(new FakePosePhotoProposalRepository(proposal), new FakeContributorEmails((Alice.Id, "alice@example.org")))
            .Handle(new GetPendingPoseProposals(Bruno.Id), Ct)).Value!;

        queue.ShouldHaveSingleItem().ShouldBeOfType<PendingPosePhotoProposalDto>().ShouldSatisfyAllConditions(
            p => p.Id.ShouldBe(proposal.Id),
            p => p.Pose.ShouldBe(_bird.Id),
            p => p.PoseName.ShouldBe(_bird.Values.Name),
            p => p.PosePhotoCount.ShouldBe(3),
            p => p.Photo.ShouldBe(proposal.Proposed),
            p => p.Dimensions.ShouldBe(new PhotoDimensions(1600, 1200)),
            p => p.Preview.Page.ShouldBe($"/contribution/pose-photo-proposals/{proposal.Id.Value}/photo/page"),
            p => p.ContributorEmail.ShouldBe("alice@example.org"),
            p => p.IsYou.ShouldBeFalse(),
            p => p.SubmittedAt.ShouldBe(Monday));
    }

    [Fact]
    public async Task Handle_Should_KeepThePhotoOfADeletedAccountWithoutEmail_When_QueueRead()
    {
        var queue = (await Queue(new FakePosePhotoProposalRepository(AProposalOfBird(Monday)), new FakeContributorEmails())
            .Handle(new GetPendingPoseProposals(Bruno.Id), Ct)).Value!;

        queue.ShouldHaveSingleItem().ShouldBeOfType<PendingPosePhotoProposalDto>().ContributorEmail.ShouldBeNull();
    }

    [Fact]
    public async Task Handle_Should_CountPhotoProposals_When_CountingPending()
    {
        var count = await new CountPendingPoseProposalsHandler(
                new FakePendingPoseProposalsReader(), new FakePendingPoseRevisionsReader(), new FakePendingTransitionProposalsReader(),
                new FakePosePhotoProposalRepository(AProposalOfBird(Monday), AProposalOfBird(Monday)))
            .Handle(new CountPendingPoseProposals(), Ct);

        count.Value.ShouldBe(2);
    }

    [Fact]
    public async Task Handle_Should_IncludePhotoProposalsWithPreviewAndRemovedFromPose_When_MyProposalsRead()
    {
        var pending = AProposalOfBird(Monday.AddDays(2));
        var stillPublished = AProposalOfBird(Monday.AddDays(1));
        stillPublished.Accept(Bruno, PhotoAdjustments.None, null, Monday.AddDays(3));
        var removed = AProposalOfBird(Monday);
        removed.Accept(Bruno, PhotoAdjustments.None, null, Monday.AddDays(3));
        var publishedSources = new PhotoSources("/catalog/photos/p/thumbnail", "/catalog/photos/p/page", "/catalog/photos/p/enlarged");
        _catalogPhotos.Published[stillPublished.Id] = publishedSources;

        var mine = (await new GetMyProposalsHandler(
                new FakeMyPoseProposalsReader(), new FakeMyPoseRevisionsReader(), new FakeMyTransitionProposalsReader(), new FakeCatalogPoses(_bird),
                new FakePosePhotoProposalRepository(pending, stillPublished, removed), _catalogPhotos, new FakeProposedPhotoAddresses())
            .Handle(new GetMyProposals(Alice.Id), Ct)).Value!;

        var photos = mine.Cast<MyPosePhotoProposalDto>().ToList();
        photos.Select(p => p.Proposal.Id).ShouldBe([pending.Id, stillPublished.Id, removed.Id]);
        photos[0].Preview!.Page.ShouldBe($"/contribution/pose-photo-proposals/{pending.Id.Value}/photo/page");
        photos[1].Preview.ShouldBe(publishedSources);
        photos[2].Preview.ShouldBeNull();
        photos[2].Proposal.RemovedFromPose.ShouldBeTrue();
        photos[0].Proposal.PoseName.ShouldBe(_bird.Values.Name);
    }
}
