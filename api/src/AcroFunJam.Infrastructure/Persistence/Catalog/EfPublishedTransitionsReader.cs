using AcroFunJam.Application.Catalog.ListPublishedTransitions;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Persistence.Catalog;

/// <summary>
/// EF Core adapter of <see cref="IPublishedTransitionsReader"/> (story 15b, ADR 0044): catalog.transitions joined twice with
/// catalog.poses, in a single statement, hence a consistent snapshot with the current names of the poses. A pending proposal lives in
/// Contribution, never in catalog.transitions.
/// </summary>
public sealed class EfPublishedTransitionsReader(AcroFunJamDbContext context) : IPublishedTransitionsReader
{
    public async Task<IReadOnlyList<CatalogTransition>> GetPublishedTransitions(CancellationToken ct) =>
        [.. (await (from t in context.Set<TransitionRecord>().AsNoTracking()
                    join start in context.Set<PoseRecord>().AsNoTracking() on t.FromPoseId equals start.Id
                    join end in context.Set<PoseRecord>().AsNoTracking() on t.ToPoseId equals end.Id
                    select new Row(t.Id, t.Name, start.Id, start.Name, end.Id, end.Name, t.BaseDifficulty, t.FlyerDifficulty))
                .ToListAsync(ct)).Select(ToTransition)];

    private sealed record Row(
        Guid Id, string? Name, Guid FromId, string FromName, Guid ToId, string ToName, string BaseDifficulty, string FlyerDifficulty);

    // Stored data always met the rules when written: breaking them now is a bug.
    private static CatalogTransition ToTransition(Row row) =>
        new(
            new TransitionId(row.Id),
            TransitionName.CreateOptional(row.Name).Value,
            new TransitionPose(new PoseId(row.FromId), PoseName.Create(row.FromName).Value!),
            new TransitionPose(new PoseId(row.ToId), PoseName.Create(row.ToName).Value!),
            Difficulty.FromCodes(row.BaseDifficulty, row.FlyerDifficulty).Value!);
}
