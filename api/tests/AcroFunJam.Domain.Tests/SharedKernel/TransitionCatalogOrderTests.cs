using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.SharedKernel;

/// <summary>The order of the catalog for the transitions (story 15b, R11, ADR 0044): start pose, end pose, then the name, the unnamed one first.</summary>
public sealed class TransitionCatalogOrderTests
{
    private sealed record Item(string From, string To, string? Name = null);

    private static readonly IComparer<Item> Order = TransitionCatalogOrder.By<Item>(
        i => PoseName.Create(i.From).Value!, i => PoseName.Create(i.To).Value!, i => TransitionName.CreateOptional(i.Name).Value);

    [Fact]
    public void Compare_Should_OrderByStartPose_When_StartPosesDiffer()
    {
        var fromThrone = new Item("Throne", "Bird");
        var fromBird = new Item("Bird", "Throne");
        var fromEtoile = new Item("Étoile", "Bird");

        new[] { fromThrone, fromEtoile, fromBird }.Order(Order).ShouldBe([fromBird, fromEtoile, fromThrone]);
    }

    [Fact]
    public void Compare_Should_OrderByEndPose_When_StartPosesAreTheSame()
    {
        var toThrone = new Item("Bird", "Throne");
        var toStar = new Item("Bird", "Star", "Alpha");

        new[] { toThrone, toStar }.Order(Order).ShouldBe([toStar, toThrone]);
    }

    [Fact]
    public void Compare_Should_PutTheUnnamedTransitionFirst_When_PosesAreTheSame()
    {
        var ninjaStar = new Item("Star", "Star", "Ninja Star");
        var unnamed = new Item("Star", "Star");
        var alpha = new Item("Star", "Star", "alpha");

        new[] { ninjaStar, alpha, unnamed }.Order(Order).ShouldBe([unnamed, alpha, ninjaStar]);
    }
}
