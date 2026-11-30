using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;

namespace AcroFunJam.Application.Catalog.GetPublishedItems;

internal sealed class GetPublishedItemsHandler(IPublishedItemsReader reader) : IQueryHandler<GetPublishedItems, PublishedCatalogItems>
{
    public async Task<Result<PublishedCatalogItems>> Handle(GetPublishedItems query, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(query);
        return Result<PublishedCatalogItems>.Success(await reader.Read(query.Poses, query.Transitions, ct));
    }
}
