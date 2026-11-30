using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;

namespace AcroFunJam.Application.Catalog.PublishPosePhoto;

/// <summary>
/// The Catalog stays master of the 5 photos and of the main photo (Q316, Q324): the aggregate decides first; only then are the sizes
/// stored under a new photo, without any new processing, and deleted if the photo is not saved in the end. No lock of its own: the
/// caller holds <c>pose-photos</c> (ADR 0042).
/// </summary>
internal sealed class PublishPosePhotoHandler(
    IPoseRepository poses, IPosePhotosRepository photos, IPhotoStorage storage, IUnitOfWork unitOfWork, TimeProvider clock)
    : ICommandHandler<PublishPosePhoto, PhotoId>
{
    public async Task<Result<PhotoId>> Handle(PublishPosePhoto command, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(command);
        if (await poses.GetById(command.Pose, ct) is null) return CatalogErrors.PoseNotFound;

        var posePhotos = await photos.GetFor(command.Pose, ct) ?? PosePhotos.For(command.Pose);
        var id = new PhotoId(Guid.CreateVersion7());
        var added = posePhotos.Add(id, command.Dimensions, command.AltText, command.Credit, command.Rights, clock.GetUtcNow(), command.Source);
        if (added.IsFailure) return added.Error!;

        Result<bool> saved;
        try
        {
            await storage.Store(id, command.Renditions, ct);
            photos.Save(posePhotos);
            saved = await unitOfWork.SaveChanges(ct);
        }
        catch
        {
            await storage.Delete(id, CancellationToken.None);
            throw;
        }

        if (saved.IsSuccess) return Result<PhotoId>.Success(id);
        await storage.Delete(id, CancellationToken.None);
        return saved.Error!;
    }
}
