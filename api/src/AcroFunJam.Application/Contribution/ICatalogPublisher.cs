using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Contribution;

/// <summary>
/// Port (anti-corruption layer towards Catalog, ADR 0016): publishes the retained pose of an accepted proposal, in the
/// current transaction. The Catalog may refuse it (e.g. <c>contribution.pose-name-already-in-catalog</c>).
/// </summary>
public interface ICatalogPublisher
{
    Task<Result<bool>> PublishPose(PoseProposalId source, RetainedPose pose, CancellationToken ct);

    /// <summary>
    /// Revises a published pose with the retained revision of an accepted revision proposal, from the version it started from
    /// (story 6, ADR 0024, ADR 0026), in the current transaction.
    /// </summary>
    Task<Result<bool>> RevisePose(
        PoseRevisionProposalId source, PublishedPoseId pose, PublishedPoseVersion expected, RetainedPose retained, CancellationToken ct);

    /// <summary>
    /// Publishes the retained transition of an accepted transition proposal between its poses (story 7, ADR 0028), in the current
    /// transaction. The Catalog may refuse it (a pose no longer published, a place taken meanwhile).
    /// </summary>
    Task<Result<bool>> PublishTransition(TransitionProposalId source, TransitionPoses poses, RetainedTransition transition, CancellationToken ct);

    /// <summary>
    /// Publishes on its pose the retained photo of an accepted (or directly published) photo proposal, with its upright dimensions, the
    /// confirmation of the rights of its contributor and its generated sizes, without any new processing (story 11, ADR 0042), in the
    /// current transaction, which holds the lock of the photos of the pose. The Catalog may refuse it
    /// (<c>contribution.pose-photo-limit-reached</c>, <c>contribution.pose-not-found</c>).
    /// </summary>
    Task<Result<bool>> PublishPhoto(
        PosePhotoProposalId source, PublishedPoseId pose, RetainedPhoto photo, PhotoDimensions dimensions, RightsConfirmation rights,
        PhotoRenditions renditions, CancellationToken ct);
}
