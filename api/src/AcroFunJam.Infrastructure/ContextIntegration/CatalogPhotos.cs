using AcroFunJam.Application.Catalog.GetPhotoCounts;
using AcroFunJam.Application.Catalog.GetPhotosFromProposals;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Infrastructure.ContextIntegration;

/// <summary>
/// Anti-corruption layer Contribution → Catalog (story 11, ADR 0042): how many photos the poses have, and which photos published from
/// proposals are still on their pose, translated between the identifiers of both contexts.
/// </summary>
public sealed class CatalogPhotos(
    IQueryHandler<GetPhotoCounts, IReadOnlyDictionary<PoseId, int>> getPhotoCounts,
    IQueryHandler<GetPhotosFromProposals, IReadOnlyDictionary<SourceProposalId, PhotoSources>> getPhotosFromProposals) : ICatalogPhotos
{
    public async Task<Result<IReadOnlyDictionary<PublishedPoseId, int>>> CountsOf(IReadOnlyCollection<PublishedPoseId> poses, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(poses);
        var counts = await getPhotoCounts.Handle(new GetPhotoCounts([.. poses.Select(p => new PoseId(p.Value)).Distinct()]), ct);
        if (counts.IsFailure) return counts.Error!;
        return Result<IReadOnlyDictionary<PublishedPoseId, int>>.Success(
            counts.Value!.ToDictionary(pair => new PublishedPoseId(pair.Key.Value), pair => pair.Value));
    }

    public async Task<Result<IReadOnlyDictionary<PosePhotoProposalId, PhotoSources>>> PublishedFrom(
        IReadOnlyCollection<PosePhotoProposalId> proposals, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(proposals);
        var published = await getPhotosFromProposals.Handle(new GetPhotosFromProposals([.. proposals.Select(p => new SourceProposalId(p.Value))]), ct);
        if (published.IsFailure) return published.Error!;
        return Result<IReadOnlyDictionary<PosePhotoProposalId, PhotoSources>>.Success(
            published.Value!.ToDictionary(pair => new PosePhotoProposalId(pair.Key.Value), pair => pair.Value));
    }
}
