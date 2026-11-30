using AcroFunJam.Application.Catalog;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Infrastructure.Persistence;

namespace AcroFunJam.Infrastructure.ContextIntegration;

/// <summary>
/// PostgreSQL adapter of <see cref="IPosePhotosLock"/> (ADR 0039): a transaction-level advisory lock « pose-photos: … », distinct
/// from the lock of the pose (« pose: … »), so that a photo is added while a revision of the pose is submitted (R15).
/// </summary>
public sealed class PgPosePhotosLock(AcroFunJamDbContext context) : IPosePhotosLock
{
    private const string LockKeyPrefix = "pose-photos:";

    /// <summary>The key of the lock of the photos of a pose, also taken by Contribution for a photo proposal (ADR 0042).</summary>
    internal static string LockKeyOf(Guid pose) => LockKeyPrefix + pose;

    public Task<Result<T>> Run<T>(PoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct) =>
        AdvisoryLocks.RunLocked(context, [LockKeyOf(pose.Value)], work, ct);
}
