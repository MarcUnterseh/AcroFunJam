using AcroFunJam.Application.Catalog.GetPublishedItems;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Infrastructure.Persistence;
using AcroFunJam.Infrastructure.Persistence.Catalog;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Tests.Persistence.Catalog;

/// <summary>
/// The published elements among some identifiers (story 15, ADR 0043): catalog.poses and catalog.transitions, the poses of each
/// transition under their current names; an identifier of nothing published (pending proposal, unknown) is left out (M7).
/// </summary>
[Trait("Category", "Integration")]
public sealed class EfPublishedItemsReaderTests(PostgreSqlFixture database) : IClassFixture<PostgreSqlFixture>, IAsyncLifetime
{
    private static readonly DateTimeOffset Now = new(2026, 11, 30, 10, 0, 0, TimeSpan.Zero);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly Pose _throne = EfPoseRepositoryTests.APublishedPose("Throne");
    private readonly Pose _bird = EfPoseRepositoryTests.APublishedPose("Bird");
    private Transition _pop = null!;

    public async ValueTask InitializeAsync()
    {
        await using var context = database.CreateDbContext();
        await context.Database.MigrateAsync(Ct);
        await context.Set<TransitionRecord>().ExecuteDeleteAsync(Ct);
        await context.Set<PoseRecord>().ExecuteDeleteAsync(Ct);
        var aggregates = new TrackedAggregates();
        var poses = new EfPoseRepository(context, aggregates);
        poses.Add(_throne);
        poses.Add(_bird);
        _pop = Transition.Publish(
            new TransitionId(Guid.NewGuid()), _throne.Id, _bird.Id, TransitionName.CreateOptional("Pop").Value,
            Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Beginner).Value!, null, new TagChoice(TagSet.Empty, TagSet.Empty),
            source: null, fromPosePublished: true, toPosePublished: true, slotTaken: false, Now).Value!;
        new EfTransitionRepository(context, aggregates).Add(_pop);
        (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).IsSuccess.ShouldBeTrue();
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    private async Task<PublishedCatalogItems> Read(IReadOnlyCollection<PoseId> poses, IReadOnlyCollection<TransitionId> transitions)
    {
        await using var context = database.CreateDbContext();
        return await new EfPublishedItemsReader(context).Read(poses, transitions, Ct);
    }

    [Fact]
    public async Task Read_Should_ReturnThePosesAndTransitions_When_Published()
    {
        var items = await Read([_bird.Id], [_pop.Id]);

        items.Poses.ShouldBe([new PublishedPoseItem(_bird.Id, _bird.Name)]);
        items.Transitions.ShouldBe([
            new PublishedTransitionItem(_pop.Id, _pop.Name, new PublishedPoseItem(_throne.Id, _throne.Name), new PublishedPoseItem(_bird.Id, _bird.Name)),
        ]);
    }

    [Fact]
    public async Task Read_Should_LeaveOut_When_PoseOrTransitionPendingOrUnknown()
    {
        var items = await Read([new PoseId(Guid.NewGuid())], [new TransitionId(Guid.NewGuid()), new TransitionId(_bird.Id.Value)]);

        items.Poses.ShouldBeEmpty();
        items.Transitions.ShouldBeEmpty();
    }

    [Fact]
    public async Task Read_Should_ReturnNothing_When_NothingAsked()
    {
        var items = await Read([], []);

        items.Poses.ShouldBeEmpty();
        items.Transitions.ShouldBeEmpty();
    }

    [Fact]
    public async Task Read_Should_ReturnCurrentName_When_PoseRenamed()
    {
        await using (var context = database.CreateDbContext())
        {
            var aggregates = new TrackedAggregates();
            var poses = new EfPoseRepository(context, aggregates);
            var bird = (await poses.GetById(_bird.Id, Ct))!;
            bird.Revise(PoseName.Create("Folded Leaf").Value!, bird.Difficulty, bird.Flow, bird.Version, nameTakenByAnotherPose: false,
                new SourceProposalId(Guid.NewGuid()), Now).IsSuccess.ShouldBeTrue();
            poses.Update(bird);
            (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).IsSuccess.ShouldBeTrue();
        }

        var items = await Read([_bird.Id], [_pop.Id]);

        items.Poses.ShouldHaveSingleItem().Name.Value.ShouldBe("Folded Leaf");
        items.Transitions.ShouldHaveSingleItem().To.Name.Value.ShouldBe("Folded Leaf");
    }
}
