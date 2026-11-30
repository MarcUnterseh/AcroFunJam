using AcroFunJam.Application.Common;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;

namespace AcroFunJam.Application.Catalog.GetPhotosFromProposals;

internal sealed class GetPhotosFromProposalsHandler(IPosePhotosRepository photos, IPhotoAddresses addresses)
    : IQueryHandler<GetPhotosFromProposals, IReadOnlyDictionary<SourceProposalId, PhotoSources>>
{
    public async Task<Result<IReadOnlyDictionary<SourceProposalId, PhotoSources>>> Handle(GetPhotosFromProposals query, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(query);
        if (query.Sources.Count == 0) return Result<IReadOnlyDictionary<SourceProposalId, PhotoSources>>.Success(new Dictionary<SourceProposalId, PhotoSources>());
        var published = await photos.PhotosFrom(query.Sources, ct);
        return Result<IReadOnlyDictionary<SourceProposalId, PhotoSources>>.Success(
            published.ToDictionary(pair => pair.Key, pair => addresses.Of(pair.Value)));
    }
}
