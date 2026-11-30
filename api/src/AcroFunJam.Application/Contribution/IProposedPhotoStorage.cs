using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution;

/// <summary>
/// Port (ADR 0042): stores the generated sizes of the photos proposed, apart from those of the catalog (keys
/// <c>proposals/{proposalId}/{size}.webp</c> in the private bucket). Contribution never sees the storage of the catalog.
/// </summary>
public interface IProposedPhotoStorage
{
    Task Store(PosePhotoProposalId proposal, PhotoRenditions renditions, CancellationToken ct);

    /// <summary>Every size of a proposal, to hand them over to the catalog on acceptance; none when they are not stored.</summary>
    Task<PhotoRenditions?> Read(PosePhotoProposalId proposal, CancellationToken ct);

    /// <summary>The content of a size; none when it is not stored.</summary>
    Task<Stream?> Open(PosePhotoProposalId proposal, PhotoRendition rendition, CancellationToken ct);

    /// <summary>Deletes the sizes of a proposal, at best: a failure is logged by the adapter, never thrown (orphans are swept).</summary>
    Task Delete(PosePhotoProposalId proposal, CancellationToken ct);
}

/// <summary>Port (ADR 0042): the addresses the site loads the sizes of a pending proposal from (served only to whoever may see it).</summary>
public interface IProposedPhotoAddresses
{
    PhotoSources Of(PosePhotoProposalId proposal);
}
