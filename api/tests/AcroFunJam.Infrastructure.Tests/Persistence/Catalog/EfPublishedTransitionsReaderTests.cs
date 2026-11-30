using AcroFunJam.Application.Catalog.ListPublishedTransitions;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Infrastructure.Persistence;
using AcroFunJam.Infrastructure.Persistence.Catalog;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Tests.Persistence.Catalog;

/// <summary>Story 15b, R11 (ADR 0044): reading the published transitions with their poses under their current names.</summary>
[Trait("Category", "Integration")]
public sealed class EfPublishedTransitionsReaderTests(PostgreSqlFixture database) : IClassFixture<PostgreSqlFixture>
{
    private static readonly DateTimeOffset Now = new(2026, 11, 30, 10, 0, 0, TimeSpan.Zero);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task GetPublishedTransitions_Should_ReturnEmpty_When_NoTransitionPublished()
    {
        await Publish([EfPoseRepositoryTests.APublishedPose("Bird")], []);

        await using var context = database.CreateDbContext();

        (await new EfPublishedTransitionsReader(context).GetPublishedTransitions(Ct)).ShouldBeEmpty();
    }

    [Fact]
    public async Task GetPublishedTransitions_Should_ReturnPosesAndDifficulties_When_TransitionPublished()
    {
        var throne = EfPoseRepositoryTests.APublishedPose("Throne");
        var bird = EfPoseRepositoryTests.APublishedPose("Bird");
        var difficulty = Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Discovery).Value!;
        var transition = ATransition(throne.Id, bird.Id, "Pop to Bird", difficulty);
        await Publish([throne, bird], [transition]);

        await using var context = database.CreateDbContext();

        (await new EfPublishedTransitionsReader(context).GetPublishedTransitions(Ct)).ShouldHaveSingleItem().ShouldBe(
            new CatalogTransition(
                transition.Id, transition.Name, new TransitionPose(throne.Id, throne.Name), new TransitionPose(bird.Id, bird.Name), difficulty));
    }

    [Fact]
    public async Task GetPublishedTransitions_Should_ReturnCurrentPoseName_When_PoseRenamed()
    {
        var leaf = EfPoseRepositoryTests.APublishedPose("Foldd Leaf");
        var bird = EfPoseRepositoryTests.APublishedPose("Bird");
        await Publish([leaf, bird], [ATransition(leaf.Id, bird.Id)]);
        await using (var context = database.CreateDbContext())
        {
            await context.Set<PoseRecord>().Where(p => p.Id == leaf.Id.Value)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.Name, "Folded Leaf").SetProperty(p => p.NameKey, "folded leaf"), Ct);
        }

        await using var readContext = database.CreateDbContext();

        (await new EfPublishedTransitionsReader(readContext).GetPublishedTransitions(Ct)).ShouldHaveSingleItem().From.Name.Value
            .ShouldBe("Folded Leaf");
    }

    [Fact]
    public async Task GetPublishedTransitions_Should_ReturnOnce_When_TransitionGoesFromAPoseToItself()
    {
        var star = EfPoseRepositoryTests.APublishedPose("Star");
        var ninjaStar = ATransition(star.Id, star.Id, "Ninja Star");
        await Publish([star], [ninjaStar]);

        await using var context = database.CreateDbContext();

        var listed = (await new EfPublishedTransitionsReader(context).GetPublishedTransitions(Ct)).ShouldHaveSingleItem();
        listed.Id.ShouldBe(ninjaStar.Id);
        listed.From.ShouldBe(listed.To);
    }

    private static Transition ATransition(PoseId from, PoseId to, string? name = null, Difficulty? difficulty = null) =>
        Transition.Publish(
            new TransitionId(Guid.NewGuid()), from, to, TransitionName.CreateOptional(name).Value,
            difficulty ?? Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Beginner).Value!, null,
            new TagChoice(TagSet.Empty, TagSet.Empty), source: null, fromPosePublished: true, toPosePublished: true, slotTaken: false, Now).Value!;

    private async Task Publish(IEnumerable<Pose> poses, IEnumerable<Transition> transitions)
    {
        await using (var context = database.CreateDbContext())
        {
            await context.Database.MigrateAsync(Ct);
            await context.Set<TransitionRecord>().ExecuteDeleteAsync(Ct);
            await context.Set<PoseRecord>().ExecuteDeleteAsync(Ct);
            var aggregates = new TrackedAggregates();
            var repository = new EfPoseRepository(context, aggregates);
            foreach (var pose in poses) repository.Add(pose);
            (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).IsSuccess.ShouldBeTrue();
        }

        await using (var context = database.CreateDbContext())
        {
            var aggregates = new TrackedAggregates();
            var repository = new EfTransitionRepository(context, aggregates);
            foreach (var transition in transitions) repository.Add(transition);
            (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).IsSuccess.ShouldBeTrue();
        }
    }
}
