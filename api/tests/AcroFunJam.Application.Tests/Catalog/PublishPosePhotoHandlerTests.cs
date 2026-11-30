using AcroFunJam.Application.Catalog.GetPhotoCounts;
using AcroFunJam.Application.Catalog.GetPhotosFromProposals;
using AcroFunJam.Application.Catalog.PublishPosePhoto;
using AcroFunJam.Application.Photos;
using AcroFunJam.Application.Tests.Common;
using AcroFunJam.Application.Tests.Identity;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Catalog;

/// <summary>
/// The Catalog side of a photo proposal (story 11, ADR 0042): publishing a photo already processed, with its proposal of origin,
/// and the reads Contribution needs (how many photos a pose has, which photos published from proposals are still on their pose).
/// </summary>
public sealed class PublishPosePhotoHandlerTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 3, 12, 0, 0, TimeSpan.Zero);
    private static readonly ConfirmingAccountId Alice = new(Guid.NewGuid());
    private static readonly SourceProposalId AlicesProposal = new(Guid.NewGuid());
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly FakePoseRepository _poses = new();
    private readonly FakePosePhotosRepository _photos = new();
    private readonly FakePhotoStorage _storage = new();
    private readonly FakeUnitOfWork _unitOfWork = new();
    private readonly Pose _bird;

    private static readonly PhotoRenditions Renditions = new(
    [
        new RenderedPhoto(PhotoRendition.Thumbnail, 192, 192, new byte[] { 1 }),
        new RenderedPhoto(PhotoRendition.Page, 900, 1200, new byte[] { 2 }),
        new RenderedPhoto(PhotoRendition.Enlarged, 1200, 1600, new byte[] { 3 }),
    ]);

    public PublishPosePhotoHandlerTests()
    {
        _bird = Pose.Publish(new PoseId(Guid.NewGuid()), PoseName.Create("Bird").Value!,
            Difficulty.Create(DifficultyLevel.Discovery, DifficultyLevel.Beginner).Value!, FlowBoundaries.Create(true, true).Value!,
            source: null, nameAlreadyPublished: false, Now).Value!;
        _poses.Add(_bird);
    }

    private PublishPosePhotoHandler Handler(FakeUnitOfWork? unitOfWork = null) =>
        new(_poses, _photos, _storage, unitOfWork ?? _unitOfWork, new FixedTimeProvider(Now));

    private PublishPosePhoto Publishing(PoseId? pose = null) => new(
        pose ?? _bird.Id, AltText.Create("Bird vue de face").Value, PhotoCredit.Create("Léa Martin").Value!, new PhotoDimensions(1200, 1600),
        new RightsConfirmation(Alice, Now.AddDays(-1)), Renditions, AlicesProposal);

    private void WithPhotos(int count)
    {
        var photos = PosePhotos.For(_bird.Id);
        for (var n = 0; n < count; n++)
        {
            photos.Add(new PhotoId(Guid.NewGuid()), new PhotoDimensions(1600, 1200), null, PhotoCredit.Create("Paul").Value!,
                new RightsConfirmation(Alice, Now), Now, source: null);
        }

        _photos.Stored[_bird.Id] = photos;
    }

    [Fact]
    public async Task Handle_Should_StoreTheSizesAndAddThePhotoWithItsSource_When_PoseHasRoom()
    {
        WithPhotos(2);

        var id = (await Handler().Handle(Publishing(), Ct)).Value;

        _storage.Files[id].ShouldBe(Renditions);
        var added = _photos.Stored[_bird.Id].InPresentationOrder()[^1];
        added.ShouldSatisfyAllConditions(
            p => p.Id.ShouldBe(id),
            p => p.Source.ShouldBe(AlicesProposal),
            p => p.Dimensions.ShouldBe(new PhotoDimensions(1200, 1600)),
            p => p.AltText!.Value.ShouldBe("Bird vue de face"),
            p => p.Rights.ShouldBe(new RightsConfirmation(Alice, Now.AddDays(-1))),
            p => p.AddedAt.ShouldBe(Now));
        _unitOfWork.Saves.ShouldBe(1);
    }

    [Fact]
    public async Task Handle_Should_Fail_With_PhotoLimitReached_AndStoreNothing_When_PoseHasFivePhotos()
    {
        WithPhotos(5);

        (await Handler().Handle(Publishing(), Ct)).Error.ShouldBe(CatalogErrors.PhotoLimitReached);

        _storage.Files.ShouldBeEmpty();
        _photos.Saved.ShouldBeEmpty();
        _unitOfWork.Saves.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_DeleteTheSizes_When_TheSaveFails()
    {
        var refusing = new FakeUnitOfWork(CatalogErrors.PhotoLimitReached);

        (await Handler(refusing).Handle(Publishing(), Ct)).IsFailure.ShouldBeTrue();

        _storage.Files.ShouldBeEmpty();
        _storage.Deleted.ShouldHaveSingleItem();
    }

    [Fact]
    public async Task Handle_Should_Fail_With_PoseNotFound_When_PoseIsGone()
    {
        (await Handler().Handle(Publishing(new PoseId(Guid.NewGuid())), Ct)).Error.ShouldBe(CatalogErrors.PoseNotFound);
        _storage.Files.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_CountOnlyPublishedPhotos_When_PoseHasPhotos()
    {
        WithPhotos(3);
        var throne = new PoseId(Guid.NewGuid());

        var counts = (await new GetPhotoCountsHandler(_photos).Handle(new GetPhotoCounts([_bird.Id, throne]), Ct)).Value!;

        counts.ShouldBe(new Dictionary<PoseId, int> { [_bird.Id] = 3, [throne] = 0 });
    }

    [Fact]
    public async Task Handle_Should_OmitRemovedPhotos_When_ReadingFromProposals()
    {
        var published = (await Handler().Handle(Publishing(), Ct)).Value;
        var removedSource = new SourceProposalId(Guid.NewGuid());

        var sources = (await new GetPhotosFromProposalsHandler(_photos, new FakePhotoAddresses())
            .Handle(new GetPhotosFromProposals([AlicesProposal, removedSource]), Ct)).Value!;

        sources.Keys.ShouldBe([AlicesProposal]);
        sources[AlicesProposal].Page.ShouldBe($"/catalog/photos/{published.Value}/page");
    }
}
