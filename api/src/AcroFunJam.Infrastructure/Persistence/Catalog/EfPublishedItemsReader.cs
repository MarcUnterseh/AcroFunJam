using System.Data;
using AcroFunJam.Application.Catalog.GetPublishedItems;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Persistence.Catalog;

/// <summary>
/// EF Core adapter of <see cref="IPublishedItemsReader"/> (ADR 0043): the asked rows of catalog.poses and catalog.transitions, and the
/// poses of these transitions, read in one read-only snapshot (REPEATABLE READ), so that a transition never misses its poses.
/// </summary>
public sealed class EfPublishedItemsReader(AcroFunJamDbContext context) : IPublishedItemsReader
{
    public async Task<PublishedCatalogItems> Read(
        IReadOnlyCollection<PoseId> poses, IReadOnlyCollection<TransitionId> transitions, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(poses);
        ArgumentNullException.ThrowIfNull(transitions);
        if (poses.Count == 0 && transitions.Count == 0) return new PublishedCatalogItems([], []);

        await using var snapshot = context.Database.CurrentTransaction is null
            ? await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct)
            : null;
        var transitionIds = transitions.Select(t => t.Value).ToList();
        var transitionRecords = await context.Set<TransitionRecord>().AsNoTracking()
            .Where(t => transitionIds.Contains(t.Id))
            .Select(t => new { t.Id, t.Name, t.FromPoseId, t.ToPoseId })
            .ToListAsync(ct);
        var poseIds = poses.Select(p => p.Value)
            .Concat(transitionRecords.SelectMany(t => new[] { t.FromPoseId, t.ToPoseId }))
            .Distinct()
            .ToList();
        var names = await context.Set<PoseRecord>().AsNoTracking()
            .Where(p => poseIds.Contains(p.Id))
            .Select(p => new { p.Id, p.Name })
            .ToDictionaryAsync(p => p.Id, p => new PublishedPoseItem(new PoseId(p.Id), StoredName(p.Name)), ct);

        return new PublishedCatalogItems(
            [.. poses.Distinct().Where(p => names.ContainsKey(p.Value)).Select(p => names[p.Value])],
            [
                .. transitionRecords.Select(t => new PublishedTransitionItem(
                    new TransitionId(t.Id), TransitionName.CreateOptional(t.Name).Value, names[t.FromPoseId], names[t.ToPoseId])),
            ]);
    }

    // Stored data always met the rules when written: breaking them now is a bug.
    private static PoseName StoredName(string name) =>
        PoseName.Create(name).Value ?? throw new InvalidOperationException($"Invalid stored pose name « {name} ».");
}
