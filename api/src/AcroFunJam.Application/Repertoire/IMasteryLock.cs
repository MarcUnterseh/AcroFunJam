using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire;

/// <summary>
/// Port (ADR 0043): runs a change of a mastery under the lock <c>mastery:&lt;practitioner&gt;:&lt;kind&gt;:&lt;id&gt;</c> (read, decide,
/// save), so that « en base » then « en flyer » checked quickly on the same element are both kept. Never taken with another lock.
/// </summary>
public interface IMasteryLock
{
    Task<Result<T>> Run<T>(MasteryId mastery, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct);
}
