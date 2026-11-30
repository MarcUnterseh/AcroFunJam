using AcroFunJam.Application.Repertoire;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Infrastructure.Persistence;

namespace AcroFunJam.Infrastructure.ContextIntegration;

/// <summary>
/// PostgreSQL adapter of <see cref="IMasteryLock"/> (ADR 0043): a transaction-level advisory lock
/// « mastery:&lt;practitioner&gt;:&lt;kind&gt;:&lt;id&gt; », one per mastery, never taken with another lock.
/// </summary>
public sealed class PgMasteryLock(AcroFunJamDbContext context) : IMasteryLock
{
    private const string LockKeyPrefix = "mastery:";

    public Task<Result<T>> Run<T>(MasteryId mastery, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct)
    {
        var kind = mastery.Item.Kind == CatalogItemKind.Pose ? "pose" : "transition";
        return AdvisoryLocks.RunLocked(context, [$"{LockKeyPrefix}{mastery.Practitioner.Value}:{kind}:{mastery.Item.Id}"], work, ct);
    }
}
