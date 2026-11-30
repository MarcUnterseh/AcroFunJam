using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Catalog;

namespace AcroFunJam.Application.Catalog;

/// <summary>Port (ADR 0039): the addresses the site loads the generated sizes of a photo from.</summary>
public interface IPhotoAddresses
{
    PhotoSources Of(PhotoId photo);
}
