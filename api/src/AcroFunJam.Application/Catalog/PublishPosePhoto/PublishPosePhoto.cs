using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Catalog.PublishPosePhoto;

/// <summary>
/// Publishes on a pose a photo already processed, from an accepted proposal (<paramref name="Source"/>, story 11, ADR 0042): its texts,
/// its upright dimensions, the confirmation of the rights given by its contributor, and its generated sizes, stored under a new photo.
/// Runs in the caller's transaction, which holds the lock <c>pose-photos</c>.
/// </summary>
public sealed record PublishPosePhoto(
    PoseId Pose, AltText? AltText, PhotoCredit Credit, PhotoDimensions Dimensions, RightsConfirmation Rights, PhotoRenditions Renditions,
    SourceProposalId Source);
