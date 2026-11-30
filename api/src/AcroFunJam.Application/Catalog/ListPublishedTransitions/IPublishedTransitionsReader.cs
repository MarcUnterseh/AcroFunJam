namespace AcroFunJam.Application.Catalog.ListPublishedTransitions;

/// <summary>Port: reads the transitions published in the catalog, with their poses under their current names, in any order.</summary>
public interface IPublishedTransitionsReader
{
    Task<IReadOnlyList<CatalogTransition>> GetPublishedTransitions(CancellationToken ct);
}
