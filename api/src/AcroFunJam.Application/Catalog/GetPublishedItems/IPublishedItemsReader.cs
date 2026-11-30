using AcroFunJam.Domain.Catalog;

namespace AcroFunJam.Application.Catalog.GetPublishedItems;

/// <summary>Read port: the published poses and transitions among these identifiers, with the current names (ADR 0043).</summary>
public interface IPublishedItemsReader
{
    Task<PublishedCatalogItems> Read(IReadOnlyCollection<PoseId> poses, IReadOnlyCollection<TransitionId> transitions, CancellationToken ct);
}
