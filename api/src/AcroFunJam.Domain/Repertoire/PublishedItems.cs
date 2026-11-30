using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>A published pose as the Repertoire knows it (story 15): its identifier in the Catalog and its current name.</summary>
public sealed record PublishedPose(Guid Id, PoseName Name);

/// <summary>A published transition as the Repertoire knows it (story 15): its optional name and its poses, under their current names.</summary>
public sealed record PublishedTransition(Guid Id, TransitionName? Name, PublishedPose From, PublishedPose To);

/// <summary>
/// What the Catalog says of some elements (story 15, ADR 0043): those still published, under their current names. An element missing
/// from it is not published (M7, Q341).
/// </summary>
public sealed record PublishedItems
{
    public static PublishedItems None { get; } = new([], []);

    public IReadOnlyCollection<PublishedPose> Poses { get; }

    public IReadOnlyCollection<PublishedTransition> Transitions { get; }

    public PublishedItems(IEnumerable<PublishedPose> poses, IEnumerable<PublishedTransition> transitions)
    {
        ArgumentNullException.ThrowIfNull(poses);
        ArgumentNullException.ThrowIfNull(transitions);
        Poses = [.. poses];
        Transitions = [.. transitions];
    }

    /// <summary>This element, if it is published; otherwise the pose or the transition is not found (M7).</summary>
    public Result<CatalogItem> Require(CatalogItem item) => item.Kind switch
    {
        CatalogItemKind.Pose when Poses.Any(p => p.Id == item.Id) => Result<CatalogItem>.Success(item),
        CatalogItemKind.Pose => RepertoireErrors.PoseNotFound,
        _ when Transitions.Any(t => t.Id == item.Id) => Result<CatalogItem>.Success(item),
        _ => RepertoireErrors.TransitionNotFound,
    };
}
