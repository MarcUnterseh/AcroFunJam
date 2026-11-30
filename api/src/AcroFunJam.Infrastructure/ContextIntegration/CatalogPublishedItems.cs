using AcroFunJam.Application.Catalog.GetPublishedItems;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Repertoire;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Infrastructure.ContextIntegration;

/// <summary>
/// Anti-corruption layer Repertoire → Catalog (ADR 0043): asks the Catalog which of these elements are published, in one batch, and
/// translates its answer. A failure of the Catalog is passed on: reading it as « not published » would hide a repertoire.
/// </summary>
public sealed class CatalogPublishedItems(IQueryHandler<GetPublishedItems, PublishedCatalogItems> getPublishedItems) : IPublishedCatalogItems
{
    public async Task<Result<PublishedItems>> Describe(IReadOnlyCollection<CatalogItem> items, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(items);
        var answer = await getPublishedItems.Handle(new GetPublishedItems(
            [.. items.Where(i => i.Kind == CatalogItemKind.Pose).Select(i => new PoseId(i.Id))],
            [.. items.Where(i => i.Kind == CatalogItemKind.Transition).Select(i => new TransitionId(i.Id))]), ct);
        if (answer.IsFailure) return answer.Error!;

        return Result<PublishedItems>.Success(new PublishedItems(
            answer.Value!.Poses.Select(Pose),
            answer.Value.Transitions.Select(t => new PublishedTransition(t.Id.Value, t.Name, Pose(t.From), Pose(t.To)))));
    }

    private static PublishedPose Pose(PublishedPoseItem pose) => new(pose.Id.Value, pose.Name);
}
