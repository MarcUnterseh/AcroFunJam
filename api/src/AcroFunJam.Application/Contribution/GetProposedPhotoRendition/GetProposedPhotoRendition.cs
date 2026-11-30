using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.GetProposedPhotoRendition;

/// <summary>
/// A size of the photo of a pending proposal, for its contributor or for a person who may decide on it (story 11, Q318); none for a
/// visitor (<paramref name="Viewer"/> absent).
/// </summary>
public sealed record GetProposedPhotoRendition(PosePhotoProposalId Proposal, PhotoRendition Rendition, ContributorId? Viewer);
