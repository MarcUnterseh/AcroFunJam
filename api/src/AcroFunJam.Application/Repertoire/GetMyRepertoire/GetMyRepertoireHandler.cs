using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire.GetMyRepertoire;

/// <summary>
/// The masteries of the practitioner, described by the Catalog in one batch (current names, ADR 0043), then presented in the order of
/// the repertoire, the elements no longer published left out.
/// </summary>
internal sealed class GetMyRepertoireHandler(IMasteriesReader masteries, IPublishedCatalogItems catalog)
    : IQueryHandler<GetMyRepertoire, PractitionerRepertoire>
{
    public async Task<Result<PractitionerRepertoire>> Handle(GetMyRepertoire query, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(query);
        var mastered = await masteries.MasteriesOf(query.Practitioner, ct);
        var described = await catalog.Describe([.. mastered.Select(m => m.Id.Item)], ct);
        if (described.IsFailure) return described.Error!;
        return Result<PractitionerRepertoire>.Success(PractitionerRepertoire.Present(mastered, described.Value!));
    }
}
