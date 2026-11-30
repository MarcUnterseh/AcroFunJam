using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;

namespace AcroFunJam.Application.Catalog.GetPhotoCounts;

/// <summary>Each pose asked for, with its number of photos; none for a pose without photo.</summary>
internal sealed class GetPhotoCountsHandler(IPosePhotosRepository photos) : IQueryHandler<GetPhotoCounts, IReadOnlyDictionary<PoseId, int>>
{
    public async Task<Result<IReadOnlyDictionary<PoseId, int>>> Handle(GetPhotoCounts query, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(query);
        var counts = await photos.CountsOf(query.Poses, ct);
        return Result<IReadOnlyDictionary<PoseId, int>>.Success(query.Poses.Distinct().ToDictionary(p => p, p => counts.GetValueOrDefault(p)));
    }
}
