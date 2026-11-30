namespace AcroFunJam.Domain.SharedKernel;

/// <summary>
/// The order of the catalog for the transitions (M12, R11, ADR 0044): the start pose, then the end pose, both in the order of the
/// catalog, then the name, the unnamed transition first. Shared by every list of transitions: the catalog, the carriers of a tag, the
/// page of a pose and the repertoire.
/// </summary>
public static class TransitionCatalogOrder
{
    /// <summary>The order of transitions read through their start pose, end pose and name.</summary>
    public static IComparer<T> By<T>(Func<T, PoseName> from, Func<T, PoseName> to, Func<T, TransitionName?> name)
    {
        ArgumentNullException.ThrowIfNull(from);
        ArgumentNullException.ThrowIfNull(to);
        ArgumentNullException.ThrowIfNull(name);
        return Comparer<T>.Create((x, y) =>
        {
            if (ReferenceEquals(x, y)) return 0;
            if (x is null) return -1;
            if (y is null) return 1;
            var byFrom = PoseName.CatalogOrder.Compare(from(x), from(y));
            if (byFrom != 0) return byFrom;
            var byTo = PoseName.CatalogOrder.Compare(to(x), to(y));
            return byTo != 0 ? byTo : TransitionName.CatalogOrder.Compare(name(x), name(y));
        });
    }

    /// <summary>
    /// The order of transitions sharing one of their poses, read through the other pose and the name (the page of a pose, C3).
    /// </summary>
    public static IComparer<T> By<T>(Func<T, PoseName> otherPose, Func<T, TransitionName?> name)
    {
        ArgumentNullException.ThrowIfNull(otherPose);
        return By(otherPose, otherPose, name);
    }
}
