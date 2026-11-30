using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire;

/// <summary>
/// Port (anti-corruption layer towards the Catalog, ADR 0043): which of these elements are published, under their current names, in
/// one batch. An element missing from the answer is not published; a failure of the Catalog is never read as « not published ».
/// </summary>
public interface IPublishedCatalogItems
{
    Task<Result<PublishedItems>> Describe(IReadOnlyCollection<CatalogItem> items, CancellationToken ct);
}
