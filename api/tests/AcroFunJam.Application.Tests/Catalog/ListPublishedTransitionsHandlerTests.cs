using AcroFunJam.Application.Catalog.ListPublishedTransitions;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Catalog;

/// <summary>Story 15b, R11 (ADR 0044): the list of the transitions published in the catalog.</summary>
public sealed class ListPublishedTransitionsHandlerTests
{
    private static readonly Difficulty Beginner = Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Beginner).Value!;

    private static CatalogTransition Transition(string from, string to, string? name = null, Difficulty? difficulty = null) =>
        new(
            new TransitionId(Guid.NewGuid()), TransitionName.CreateOptional(name).Value,
            new TransitionPose(new PoseId(Guid.NewGuid()), PoseName.Create(from).Value!),
            new TransitionPose(new PoseId(Guid.NewGuid()), PoseName.Create(to).Value!),
            difficulty ?? Beginner);

    [Fact]
    public async Task Handle_Should_ReturnEmptyList_When_CatalogHasNoTransition()
    {
        var handler = new ListPublishedTransitionsHandler(new FakePublishedTransitionsReader([]));

        var result = await handler.Handle(new ListPublishedTransitions(), TestContext.Current.CancellationToken);

        result.IsSuccess.ShouldBeTrue();
        result.Value.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_ReturnPublishedTransitions_When_CatalogContainsSome()
    {
        var advanced = Difficulty.Create(DifficultyLevel.Advanced, DifficultyLevel.Discovery).Value!;
        var ninjaStar = Transition("Star", "Star", "Ninja Star", advanced);
        var handler = new ListPublishedTransitionsHandler(new FakePublishedTransitionsReader([ninjaStar]));

        var result = await handler.Handle(new ListPublishedTransitions(), TestContext.Current.CancellationToken);

        result.Value.ShouldNotBeNull().ShouldHaveSingleItem().ShouldBe(ninjaStar);
    }

    [Fact]
    public async Task Handle_Should_ReturnTransitionsInCatalogOrder_When_ReaderReturnsThemUnordered()
    {
        var throneToBird = Transition("Throne", "Bird");
        var ninjaStar = Transition("Star", "Star", "Ninja Star");
        var birdToThrone = Transition("Bird", "Throne");
        var starToStar = Transition("Star", "Star");
        var handler = new ListPublishedTransitionsHandler(
            new FakePublishedTransitionsReader([throneToBird, ninjaStar, birdToThrone, starToStar]));

        var result = await handler.Handle(new ListPublishedTransitions(), TestContext.Current.CancellationToken);

        result.Value.ShouldNotBeNull().ShouldBe([birdToThrone, starToStar, ninjaStar, throneToBird]);
    }
}
