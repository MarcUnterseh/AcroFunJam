using AcroFunJam.Application.Catalog.ListPublishedTransitions;

namespace AcroFunJam.Application.Tests.Catalog;

/// <summary>In-memory fake of the <see cref="IPublishedTransitionsReader"/> port.</summary>
internal sealed class FakePublishedTransitionsReader(IEnumerable<CatalogTransition> transitions) : IPublishedTransitionsReader
{
    private readonly List<CatalogTransition> _transitions = [.. transitions];

    public Task<IReadOnlyList<CatalogTransition>> GetPublishedTransitions(CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<CatalogTransition>>(_transitions.AsReadOnly());
}
