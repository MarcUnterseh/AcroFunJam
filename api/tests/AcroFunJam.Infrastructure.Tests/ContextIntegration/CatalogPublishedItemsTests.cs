using AcroFunJam.Application.Catalog.GetPublishedItems;
using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Infrastructure.ContextIntegration;

namespace AcroFunJam.Infrastructure.Tests.ContextIntegration;

/// <summary>Anti-corruption layer Repertoire → Catalog (story 15, ADR 0043): the Catalog's answer in the language of the Repertoire.</summary>
public sealed class CatalogPublishedItemsTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static readonly PublishedPoseItem Throne = new(new PoseId(Guid.NewGuid()), PoseName.Create("Throne").Value!);
    private static readonly PublishedPoseItem Bird = new(new PoseId(Guid.NewGuid()), PoseName.Create("Bird").Value!);
    private static readonly PublishedTransitionItem ThroneToBird = new(new TransitionId(Guid.NewGuid()), null, Throne, Bird);

    private sealed class FakeGetPublishedItems(Error? failure = null) : IQueryHandler<GetPublishedItems, PublishedCatalogItems>
    {
        public GetPublishedItems? Asked { get; private set; }

        public Task<Result<PublishedCatalogItems>> Handle(GetPublishedItems query, CancellationToken ct)
        {
            Asked = query;
            return Task.FromResult(failure is null
                ? Result<PublishedCatalogItems>.Success(new PublishedCatalogItems(
                    [.. new[] { Throne, Bird }.Where(p => query.Poses.Contains(p.Id))],
                    [.. new[] { ThroneToBird }.Where(t => query.Transitions.Contains(t.Id))]))
                : Result<PublishedCatalogItems>.Failure(failure));
        }
    }

    [Fact]
    public async Task Describe_Should_TranslateCatalogAnswer_When_ItemsPublished()
    {
        var catalog = new FakeGetPublishedItems();
        var unknown = CatalogItem.Pose(Guid.NewGuid());

        var described = await new CatalogPublishedItems(catalog).Describe(
            [CatalogItem.Pose(Bird.Id.Value), CatalogItem.Transition(ThroneToBird.Id.Value), unknown], Ct);

        var items = described.Value.ShouldNotBeNull();
        items.Poses.ShouldBe([new PublishedPose(Bird.Id.Value, Bird.Name)]);
        var transition = items.Transitions.ShouldHaveSingleItem();
        transition.ShouldBe(new PublishedTransition(
            ThroneToBird.Id.Value, null, new PublishedPose(Throne.Id.Value, Throne.Name), new PublishedPose(Bird.Id.Value, Bird.Name)));
        catalog.Asked.ShouldNotBeNull().Transitions.ShouldBe(new[] { ThroneToBird.Id });
        catalog.Asked.Poses.ShouldBe(new[] { Bird.Id, new PoseId(unknown.Id) });
    }

    [Fact]
    public async Task Describe_Should_PassTheFailureOn_When_TheCatalogQueryFails()
    {
        var failure = new Error("catalog.unavailable", "Indisponible.");

        (await new CatalogPublishedItems(new FakeGetPublishedItems(failure)).Describe([CatalogItem.Pose(Guid.NewGuid())], Ct))
            .Error.ShouldBe(failure);
    }
}
