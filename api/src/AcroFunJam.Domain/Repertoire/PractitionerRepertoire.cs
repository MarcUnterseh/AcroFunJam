using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>A pose of the repertoire: the published pose, under its current name, and the roles in which it is mastered (M12).</summary>
public sealed record MasteredPose(PublishedPose Pose, IReadOnlyList<PracticeRole> Roles)
{
    public bool Equals(MasteredPose? other) => other is not null && Pose == other.Pose && Roles.SequenceEqual(other.Roles);

    public override int GetHashCode() => Pose.GetHashCode();
}

/// <summary>A transition of the repertoire: the published transition, its poses under their current names, and its roles (M12).</summary>
public sealed record MasteredTransition(PublishedTransition Transition, IReadOnlyList<PracticeRole> Roles)
{
    public bool Equals(MasteredTransition? other) => other is not null && Transition == other.Transition && Roles.SequenceEqual(other.Roles);

    public override int GetHashCode() => Transition.GetHashCode();
}

/// <summary>
/// The repertoire of a practitioner as they consult it (story 15, M12, ADR 0043), a read model, not an aggregate: each mastered
/// element still published, under its current name, with its practice roles (base then flyer). The poses in catalog order, then the
/// transitions by start pose, end pose, then name, the unnamed one first. An element no longer published is left out (Q341).
/// </summary>
public sealed record PractitionerRepertoire(IReadOnlyList<MasteredPose> Poses, IReadOnlyList<MasteredTransition> Transitions)
{
    public static PractitionerRepertoire Present(IEnumerable<Mastery> masteries, PublishedItems published)
    {
        ArgumentNullException.ThrowIfNull(masteries);
        ArgumentNullException.ThrowIfNull(published);
        var held = masteries.Where(m => !m.HasNoRole).ToList();
        IReadOnlyList<PracticeRole> RolesOf(CatalogItem item) => held.FirstOrDefault(m => m.Id.Item == item)?.Roles ?? [];

        var poses = published.Poses
            .Select(pose => new MasteredPose(pose, RolesOf(CatalogItem.Pose(pose.Id))))
            .Where(pose => pose.Roles.Count > 0)
            .OrderBy(pose => pose.Pose.Name, PoseName.CatalogOrder);
        var transitions = published.Transitions
            .Select(transition => new MasteredTransition(transition, RolesOf(CatalogItem.Transition(transition.Id))))
            .Where(transition => transition.Roles.Count > 0)
            .OrderBy(transition => transition.Transition.From.Name, PoseName.CatalogOrder)
            .ThenBy(transition => transition.Transition.To.Name, PoseName.CatalogOrder)
            .ThenBy(transition => transition.Transition.Name, TransitionName.CatalogOrder);
        return new PractitionerRepertoire([.. poses], [.. transitions]);
    }
}
