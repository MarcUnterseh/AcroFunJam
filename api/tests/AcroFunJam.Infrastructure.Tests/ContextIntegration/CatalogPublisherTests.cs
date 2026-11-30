using AcroFunJam.Application.Catalog.PublishPose;
using AcroFunJam.Application.Catalog.PublishPosePhoto;
using AcroFunJam.Application.Photos;
using AcroFunJam.Application.Catalog.RevisePose;
using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Infrastructure.ContextIntegration;

namespace AcroFunJam.Infrastructure.Tests.ContextIntegration;

public sealed class CatalogPublisherTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    /// <summary>Fake of the Catalog command: records the publications, or refuses them.</summary>
    internal sealed class FakePublishPose(Error? refusal = null) : ICommandHandler<PublishPose, PoseId>
    {
        public List<PublishPose> Received { get; } = [];

        public Task<Result<PoseId>> Handle(PublishPose command, CancellationToken ct)
        {
            Received.Add(command);
            return Task.FromResult(refusal is null ? Result<PoseId>.Success(new PoseId(Guid.NewGuid())) : Result<PoseId>.Failure(refusal));
        }
    }

    private static readonly RetainedPose Throne =
        ProposedPose.Create("Throne", "beginner", "discovery", true, false).Value!.Retain(PoseAdjustments.None);

    [Fact]
    public async Task PublishPose_Should_PublishTheRetainedPoseWithItsSource_When_TheCatalogAccepts()
    {
        var catalog = new FakePublishPose();
        var source = new PoseProposalId(Guid.NewGuid());

        var result = await new CatalogPublisher(catalog, new FakeRevisePose(), new FakePublishTransition(), new FakePublishPosePhoto()).PublishPose(source, Throne, Ct);

        result.IsSuccess.ShouldBeTrue();
        catalog.Received.ShouldHaveSingleItem().ShouldBe(new PublishPose(Throne.Name, Throne.Difficulty, Throne.Flow, new SourceProposalId(source.Value)));
    }

    [Fact]
    public async Task PublishPose_Should_TranslateTheRefusal_When_TheNameIsTakenInTheCatalog()
    {
        var result = await new CatalogPublisher(new FakePublishPose(CatalogErrors.PoseNameTaken), new FakeRevisePose(), new FakePublishTransition(), new FakePublishPosePhoto())
            .PublishPose(new PoseProposalId(Guid.NewGuid()), Throne, Ct);

        result.Error.ShouldBe(ContributionErrors.PoseNameAlreadyInCatalog);
    }

    /// <summary>Fake of the Catalog command: records the revisions, or refuses them.</summary>
    internal sealed class FakeRevisePose(Error? refusal = null) : ICommandHandler<RevisePose, PoseVersion>
    {
        public List<RevisePose> Received { get; } = [];

        public Task<Result<PoseVersion>> Handle(RevisePose command, CancellationToken ct)
        {
            Received.Add(command);
            return Task.FromResult(refusal is null ? Result<PoseVersion>.Success(PoseVersion.Of(5)) : Result<PoseVersion>.Failure(refusal));
        }
    }

    [Fact]
    public async Task RevisePose_Should_ReviseThePoseWithTheRetainedRevisionFromItsVersion_When_TheCatalogAccepts()
    {
        var catalog = new FakeRevisePose();
        var source = new PoseRevisionProposalId(Guid.NewGuid());
        var pose = new PublishedPoseId(Guid.NewGuid());

        var result = await new CatalogPublisher(new FakePublishPose(), catalog, new FakePublishTransition(), new FakePublishPosePhoto()).RevisePose(source, pose, new PublishedPoseVersion(4), Throne, Ct);

        result.IsSuccess.ShouldBeTrue();
        catalog.Received.ShouldHaveSingleItem().ShouldBe(
            new RevisePose(new PoseId(pose.Value), Throne.Name, Throne.Difficulty, Throne.Flow, PoseVersion.Of(4), new SourceProposalId(source.Value))
            {
                // Story 9a: the retained tags, chosen again by the list of the Catalog (ADR 0036).
                Tags = Throne.Tags,
            });
    }

    [Theory]
    [InlineData("catalog.pose-name-taken", "contribution.pose-name-already-in-catalog")]
    [InlineData("catalog.pose-version-mismatch", "contribution.pose-changed-since-revision-started")]
    [InlineData("catalog.pose-not-found", "contribution.pose-not-found")]
    public async Task RevisePose_Should_TranslateTheRefusal_When_TheCatalogRefuses(string catalogCode, string contributionCode)
    {
        Error[] refusals = [CatalogErrors.PoseNameTaken, CatalogErrors.PoseVersionMismatch, CatalogErrors.PoseNotFound];

        var result = await new CatalogPublisher(new FakePublishPose(), new FakeRevisePose(refusals.Single(e => e.Code == catalogCode)), new FakePublishTransition(), new FakePublishPosePhoto())
            .RevisePose(new PoseRevisionProposalId(Guid.NewGuid()), new PublishedPoseId(Guid.NewGuid()), new PublishedPoseVersion(1), Throne, Ct);

        result.Error.ShouldNotBeNull().Code.ShouldBe(contributionCode);
    }

    // --- Story 11: a photo (ADR 0042) -------------------------------------------------------------

    /// <summary>Fake of the Catalog command: records the photos published, or refuses them.</summary>
    internal sealed class FakePublishPosePhoto(Error? refusal = null) : ICommandHandler<PublishPosePhoto, PhotoId>
    {
        public List<PublishPosePhoto> Received { get; } = [];

        public Task<Result<PhotoId>> Handle(PublishPosePhoto command, CancellationToken ct)
        {
            Received.Add(command);
            return Task.FromResult(refusal is null ? Result<PhotoId>.Success(new PhotoId(Guid.NewGuid())) : Result<PhotoId>.Failure(refusal));
        }
    }

    private static readonly RetainedPhoto BirdFromTheFront = RetainedPhoto.As(ProposedPhoto.Create("Bird vue de face", "Léa Martin").Value!);

    private static readonly PhotoRenditions Sizes = new([new RenderedPhoto(PhotoRendition.Page, 900, 1200, new byte[] { 2 })]);

    private static Task<Result<bool>> PublishPhoto(FakePublishPosePhoto catalog, PosePhotoProposalId source, PublishedPoseId pose) =>
        new CatalogPublisher(new FakePublishPose(), new FakeRevisePose(), new FakePublishTransition(), catalog).PublishPhoto(
            source, pose, BirdFromTheFront, new PhotoDimensions(1200, 1600), new RightsConfirmation(new ConfirmingAccountId(Guid.Empty), DateTimeOffset.UnixEpoch),
            Sizes, Ct);

    [Fact]
    public async Task PublishPhoto_Should_PublishTheRetainedPhotoWithItsSourceAndSizes_When_TheCatalogAccepts()
    {
        var catalog = new FakePublishPosePhoto();
        var source = new PosePhotoProposalId(Guid.NewGuid());
        var pose = new PublishedPoseId(Guid.NewGuid());

        (await PublishPhoto(catalog, source, pose)).IsSuccess.ShouldBeTrue();

        catalog.Received.ShouldHaveSingleItem().ShouldBe(new PublishPosePhoto(
            new PoseId(pose.Value), BirdFromTheFront.AltText, BirdFromTheFront.Credit, new PhotoDimensions(1200, 1600),
            new RightsConfirmation(new ConfirmingAccountId(Guid.Empty), DateTimeOffset.UnixEpoch), Sizes, new SourceProposalId(source.Value)));
    }

    [Theory]
    [InlineData("catalog.photo-limit-reached", "contribution.pose-photo-limit-reached")]
    [InlineData("catalog.pose-not-found", "contribution.pose-not-found")]
    public async Task PublishPhoto_Should_Translate_TheRefusal_When_TheCatalogRefuses(string catalogCode, string contributionCode)
    {
        Error[] refusals = [CatalogErrors.PhotoLimitReached, CatalogErrors.PoseNotFound];

        var result = await PublishPhoto(
            new FakePublishPosePhoto(refusals.Single(e => e.Code == catalogCode)), new PosePhotoProposalId(Guid.NewGuid()), new PublishedPoseId(Guid.NewGuid()));

        result.Error.ShouldNotBeNull().Code.ShouldBe(contributionCode);
    }
}
