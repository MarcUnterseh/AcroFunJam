using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution;

/// <summary>
/// Port (ADR 0042): runs a use case on a photo proposal in one transaction, committed only if it succeeds, serialised by the locks
/// <c>photo-proposals:&lt;contributor&gt;</c> (the limits of the contributor) then <c>pose-photos:&lt;pose&gt;</c> (the 5 photos of the
/// pose, shared with the Catalog), always in this order.
/// </summary>
public interface IPhotoProposalReservation
{
    /// <summary>A submission: both locks, the contributor's first.</summary>
    Task<Result<T>> Run<T>(ContributorId contributor, PublishedPoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct);

    /// <summary>An acceptance: the lock of the photos of the pose only.</summary>
    Task<Result<T>> RunForPose<T>(PublishedPoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct);
}
