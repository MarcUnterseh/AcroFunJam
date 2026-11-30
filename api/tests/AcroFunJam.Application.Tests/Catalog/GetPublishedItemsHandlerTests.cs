using AcroFunJam.Application.Catalog.GetPublishedItems;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Catalog;

/// <summary>
/// The published elements among some identifiers (Open Host Service of the Catalog, story 15, ADR 0043): current names, and the poses
/// of each transition; an identifier missing from the answer is not published.
/// </summary>
public sealed class GetPublishedItemsHandlerTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static readonly PublishedPoseItem Throne = new(new PoseId(Guid.NewGuid()), PoseName.Create("Throne").Value!);
    private static readonly PublishedPoseItem Bird = new(new PoseId(Guid.NewGuid()), PoseName.Create("Bird").Value!);
    private static readonly PublishedTransitionItem ThroneToBird =
        new(new TransitionId(Guid.NewGuid()), TransitionName.CreateOptional("Pop").Value, Throne, Bird);

    private sealed class FakePublishedItemsReader : IPublishedItemsReader
    {
        public (IReadOnlyCollection<PoseId> Poses, IReadOnlyCollection<TransitionId> Transitions)? Asked { get; private set; }

        public Task<PublishedCatalogItems> Read(IReadOnlyCollection<PoseId> poses, IReadOnlyCollection<TransitionId> transitions, CancellationToken ct)
        {
            Asked = (poses, transitions);
            return Task.FromResult(new PublishedCatalogItems(
                [.. new[] { Throne, Bird }.Where(p => poses.Contains(p.Id))],
                [.. new[] { ThroneToBird }.Where(t => transitions.Contains(t.Id))]));
        }
    }

    [Fact]
    public async Task Handle_Should_ReturnCurrentNamesAndPosesOfTransitions_When_Published()
    {
        var reader = new FakePublishedItemsReader();
        var unknown = new PoseId(Guid.NewGuid());

        var result = await new GetPublishedItemsHandler(reader).Handle(new GetPublishedItems([Bird.Id, unknown], [ThroneToBird.Id]), Ct);

        var items = result.Value.ShouldNotBeNull();
        items.Poses.ShouldBe([Bird]);
        items.Transitions.ShouldBe([ThroneToBird]);
        reader.Asked.ShouldNotBeNull().Poses.ShouldBe([Bird.Id, unknown]);
    }
}
