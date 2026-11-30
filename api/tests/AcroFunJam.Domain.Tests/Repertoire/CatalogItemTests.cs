using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Domain.Tests.Repertoire;

/// <summary>An element of the catalog a mastery refers to (story 15, M5): a pose or a transition, never one for the other.</summary>
public sealed class CatalogItemTests
{
    [Fact]
    public void Equals_Should_BeFalse_When_SameIdentifierButDifferentKind()
    {
        var id = Guid.NewGuid();

        CatalogItem.Pose(id).ShouldNotBe(CatalogItem.Transition(id));
        CatalogItem.Pose(id).ShouldBe(CatalogItem.Pose(id));
    }
}
