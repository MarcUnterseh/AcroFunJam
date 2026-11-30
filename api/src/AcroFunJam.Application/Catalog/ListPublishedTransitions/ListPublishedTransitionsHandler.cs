using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Catalog.ListPublishedTransitions;

/// <summary>Lists the published transitions in the order of the catalog (R11): the reader returns them in any order.</summary>
internal sealed class ListPublishedTransitionsHandler(IPublishedTransitionsReader reader)
    : IQueryHandler<ListPublishedTransitions, IReadOnlyList<CatalogTransition>>
{
    private static readonly IComparer<CatalogTransition> CatalogOrder =
        TransitionCatalogOrder.By<CatalogTransition>(t => t.From.Name, t => t.To.Name, t => t.Name);

    public async Task<Result<IReadOnlyList<CatalogTransition>>> Handle(ListPublishedTransitions query, CancellationToken ct) =>
        Result<IReadOnlyList<CatalogTransition>>.Success([.. (await reader.GetPublishedTransitions(ct)).Order(CatalogOrder)]);
}
