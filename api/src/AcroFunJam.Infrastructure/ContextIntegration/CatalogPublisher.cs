using AcroFunJam.Application.Catalog.PublishPose;
using AcroFunJam.Application.Catalog.PublishPosePhoto;
using AcroFunJam.Application.Photos;
using AcroFunJam.Application.Catalog.PublishTransition;
using AcroFunJam.Application.Catalog.RevisePose;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Infrastructure.ContextIntegration;

/// <summary>
/// Anti-corruption layer Contribution → Catalog (ADR 0016): translates an accepted proposal into the PublishPose
/// command of the Catalog, an accepted revision proposal into its RevisePose command (ADR 0026), an accepted transition proposal
/// into its PublishTransition command (ADR 0028), an accepted photo proposal into its PublishPosePhoto command (ADR 0042), and the refusals of the Catalog into the language of Contribution. Runs in the
/// caller's transaction (same scoped DbContext).
/// </summary>
public sealed class CatalogPublisher(
    ICommandHandler<PublishPose, PoseId> publishPose,
    ICommandHandler<RevisePose, PoseVersion> revisePose,
    ICommandHandler<PublishTransition, TransitionId> publishTransition,
    ICommandHandler<PublishPosePhoto, PhotoId> publishPosePhoto) : ICatalogPublisher
{
    public async Task<Result<bool>> PublishPose(PoseProposalId source, RetainedPose pose, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(pose);
        var published = await publishPose.Handle(
            new PublishPose(pose.Name, pose.Difficulty, pose.Flow, new SourceProposalId(source.Value)) { Tags = pose.Tags }, ct);
        if (published.IsSuccess) return Result<bool>.Success(true);

        return published.Error switch
        {
            var e when e == CatalogErrors.PoseNameTaken => ContributionErrors.PoseNameAlreadyInCatalog,
            TagNotInListError notInList => new ProposedTagsNotInListError(notInList.Tags),
            TagNotApplicableError notApplicable => new ProposedTagsNotApplicableError(notApplicable.Tags),
            _ => published.Error!,
        };
    }

    public async Task<Result<bool>> RevisePose(
        PoseRevisionProposalId source, PublishedPoseId pose, PublishedPoseVersion expected, RetainedPose retained, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(retained);
        var revised = await revisePose.Handle(
            new RevisePose(
                new PoseId(pose.Value), retained.Name, retained.Difficulty, retained.Flow, PoseVersion.Of(expected.Value),
                new SourceProposalId(source.Value)) { Tags = retained.Tags },
            ct);
        if (revised.IsSuccess) return Result<bool>.Success(true);

        return revised.Error switch
        {
            var e when e == CatalogErrors.PoseNameTaken => ContributionErrors.PoseNameAlreadyInCatalog,
            var e when e == CatalogErrors.PoseVersionMismatch => ContributionErrors.PoseChangedSinceRevisionStarted,
            var e when e == CatalogErrors.PoseNotFound => ContributionErrors.PoseNotFound,
            TagNotInListError notInList => new ProposedTagsNotInListError(notInList.Tags),
            TagNotApplicableError notApplicable => new ProposedTagsNotApplicableError(notApplicable.Tags),
            _ => revised.Error!,
        };
    }

    public async Task<Result<bool>> PublishTransition(
        TransitionProposalId source, TransitionPoses poses, RetainedTransition transition, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(poses);
        ArgumentNullException.ThrowIfNull(transition);
        var published = await publishTransition.Handle(
            new PublishTransition(
                new PoseId(poses.From.Value), new PoseId(poses.To.Value), transition.Name, transition.Difficulty, transition.Description,
                new SourceProposalId(source.Value),
                [.. transition.Tags.Ids]),
            ct);
        if (published.IsSuccess) return Result<bool>.Success(true);

        return published.Error switch
        {
            var e when e == CatalogErrors.TransitionNameTaken => ContributionErrors.TransitionNameAlreadyInCatalog,
            var e when e == CatalogErrors.UnnamedTransitionTaken => ContributionErrors.UnnamedTransitionAlreadyInCatalog,
            var e when e == CatalogErrors.FromPoseNotFound => ContributionErrors.FromPoseNotFound,
            var e when e == CatalogErrors.ToPoseNotFound => ContributionErrors.ToPoseNotFound,
            TagNotInListError notInList => new ProposedTagsNotInListError(notInList.Tags),
            _ => published.Error!,
        };
    }

    public async Task<Result<bool>> PublishPhoto(
        PosePhotoProposalId source, PublishedPoseId pose, RetainedPhoto photo, PhotoDimensions dimensions, RightsConfirmation rights,
        PhotoRenditions renditions, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(photo);
        var published = await publishPosePhoto.Handle(
            new PublishPosePhoto(
                new PoseId(pose.Value), photo.AltText, photo.Credit, dimensions, rights, renditions, new SourceProposalId(source.Value)),
            ct);
        if (published.IsSuccess) return Result<bool>.Success(true);

        return published.Error switch
        {
            var e when e == CatalogErrors.PhotoLimitReached => ContributionErrors.PosePhotoLimitReached,
            var e when e == CatalogErrors.PoseNotFound => ContributionErrors.PoseNotFound,
            _ => published.Error!,
        };
    }
}
