using AcroFunJam.Application.Catalog.GetPhotoCounts;
using AcroFunJam.Application.Catalog.GetPhotosFromProposals;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Infrastructure.ContextIntegration;

namespace AcroFunJam.Infrastructure.Tests.ContextIntegration;

/// <summary>The anti-corruption layer reading the photos of the catalog for Contribution (story 11, ADR 0042).</summary>
public sealed class CatalogPhotosTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private sealed class FakeGetPhotoCounts : IQueryHandler<GetPhotoCounts, IReadOnlyDictionary<PoseId, int>>
    {
        public Task<Result<IReadOnlyDictionary<PoseId, int>>> Handle(GetPhotoCounts query, CancellationToken ct) =>
            Task.FromResult(Result<IReadOnlyDictionary<PoseId, int>>.Success(query.Poses.ToDictionary(p => p, _ => 3)));
    }

    private sealed class FakeGetPhotosFromProposals(SourceProposalId stillPublished, PhotoSources sources)
        : IQueryHandler<GetPhotosFromProposals, IReadOnlyDictionary<SourceProposalId, PhotoSources>>
    {
        public Task<Result<IReadOnlyDictionary<SourceProposalId, PhotoSources>>> Handle(GetPhotosFromProposals query, CancellationToken ct) =>
            Task.FromResult(Result<IReadOnlyDictionary<SourceProposalId, PhotoSources>>.Success(
                query.Sources.Where(s => s == stillPublished).ToDictionary(s => s, _ => sources)));
    }

    [Fact]
    public async Task CountsOf_Should_TranslateThePosesOfTheCatalog()
    {
        var bird = new PublishedPoseId(Guid.NewGuid());
        var sources = new PhotoSources("t", "p", "e");

        var counts = await new CatalogPhotos(new FakeGetPhotoCounts(), new FakeGetPhotosFromProposals(default, sources)).CountsOf([bird], Ct);

        counts.Value.ShouldBe(new Dictionary<PublishedPoseId, int> { [bird] = 3 });
    }

    [Fact]
    public async Task PublishedFrom_Should_OmitRemovedPhotos()
    {
        var kept = new PosePhotoProposalId(Guid.NewGuid());
        var removed = new PosePhotoProposalId(Guid.NewGuid());
        var sources = new PhotoSources("t", "p", "e");

        var published = await new CatalogPhotos(new FakeGetPhotoCounts(), new FakeGetPhotosFromProposals(new SourceProposalId(kept.Value), sources))
            .PublishedFrom([kept, removed], Ct);

        published.Value.ShouldBe(new Dictionary<PosePhotoProposalId, PhotoSources> { [kept] = sources });
    }
}
