using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution;

/// <summary>Port (anti-corruption layer towards Catalog, story 11, ADR 0042): the photos of the catalog as Contribution reads them.</summary>
public interface ICatalogPhotos
{
    /// <summary>How many photos each of these poses has, every pose asked for included (0 without photo): only published photos count (Q316).</summary>
    Task<Result<IReadOnlyDictionary<PublishedPoseId, int>>> CountsOf(IReadOnlyCollection<PublishedPoseId> poses, CancellationToken ct);

    /// <summary>The photos published from these proposals that are still on their pose, with their addresses; a removed one is left out.</summary>
    Task<Result<IReadOnlyDictionary<PosePhotoProposalId, PhotoSources>>> PublishedFrom(
        IReadOnlyCollection<PosePhotoProposalId> proposals, CancellationToken ct);
}
