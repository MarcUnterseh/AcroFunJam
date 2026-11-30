using AcroFunJam.Application.Contribution;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Infrastructure.Persistence;

namespace AcroFunJam.Infrastructure.ContextIntegration;

/// <summary>
/// PostgreSQL adapter of <see cref="IPhotoProposalReservation"/> (ADR 0042): one transaction, serialised by the advisory locks
/// « photo-proposals: … » (the limits of a contributor) then « pose-photos: … », the same lock as the photos of the Catalog
/// (<see cref="PgPosePhotosLock"/>), always taken last: no cycle. It spans Contribution and the Catalog, hence its place among the
/// context integration adapters.
/// </summary>
public sealed class PgPhotoProposalReservation(AcroFunJamDbContext context) : IPhotoProposalReservation
{
    private const string ContributorLockKeyPrefix = "photo-proposals:";

    public Task<Result<T>> Run<T>(ContributorId contributor, PublishedPoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct) =>
        AdvisoryLocks.RunLocked(context, [ContributorLockKeyPrefix + contributor.Value, PgPosePhotosLock.LockKeyOf(pose.Value)], work, ct);

    public Task<Result<T>> RunForPose<T>(PublishedPoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct) =>
        AdvisoryLocks.RunLocked(context, [PgPosePhotosLock.LockKeyOf(pose.Value)], work, ct);
}
