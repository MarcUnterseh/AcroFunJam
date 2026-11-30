namespace AcroFunJam.Domain.Repertoire;

/// <summary>The kind of an element of the catalog (story 15).</summary>
public enum CatalogItemKind
{
    Pose,
    Transition,
}

/// <summary>
/// An element of the catalog a mastery refers to (story 15, Q341): a pose or a transition, by its identifier in the Catalog, never
/// its content. A pose and a transition never stand for each other (M5).
/// </summary>
public readonly record struct CatalogItem(CatalogItemKind Kind, Guid Id)
{
    public static CatalogItem Pose(Guid id) => new(CatalogItemKind.Pose, id);

    public static CatalogItem Transition(Guid id) => new(CatalogItemKind.Transition, id);
}
