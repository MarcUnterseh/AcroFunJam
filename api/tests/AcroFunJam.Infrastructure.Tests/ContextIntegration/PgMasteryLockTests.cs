using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Infrastructure.ContextIntegration;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Tests.ContextIntegration;

/// <summary>
/// The lock of a mastery (story 15, ADR 0043): two changes of the same mastery wait for each other, so that « en base » then « en flyer »
/// checked quickly are both kept; another element, or another practitioner, is not blocked.
/// </summary>
[Trait("Category", "Integration")]
public sealed class PgMasteryLockTests(PostgreSqlFixture database) : IClassFixture<PostgreSqlFixture>, IAsyncLifetime
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;
    private static readonly TimeSpan Granted = TimeSpan.FromSeconds(10);
    private static readonly TimeSpan Blocked = TimeSpan.FromMilliseconds(500);

    private static readonly PractitionerId Alice = new(Guid.NewGuid());
    private static readonly PractitionerId Chloe = new(Guid.NewGuid());
    private static readonly Guid BirdId = Guid.NewGuid();
    private static readonly MasteryId AlicesBird = new(Alice, CatalogItem.Pose(BirdId));

    public async ValueTask InitializeAsync()
    {
        await using var context = database.CreateDbContext();
        await context.Database.MigrateAsync(Ct);
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    private async Task<Result<bool>> Holding(MasteryId mastery, TaskCompletionSource held, Task release)
    {
        await using var context = database.CreateDbContext();
        return await new PgMasteryLock(context).Run(mastery, async _ =>
        {
            held.SetResult();
            await release;
            return Result<bool>.Success(true);
        }, Ct);
    }

    private async Task<Result<bool>> Taking(MasteryId mastery)
    {
        await using var context = database.CreateDbContext();
        return await new PgMasteryLock(context).Run(mastery, _ => Task.FromResult(Result<bool>.Success(true)), Ct);
    }

    [Fact]
    public async Task Run_Should_Serialize_When_SameMastery()
    {
        var held = new TaskCompletionSource();
        var release = new TaskCompletionSource();
        var holding = Holding(AlicesBird, held, release.Task);
        await held.Task.WaitAsync(Granted, Ct);

        var waiting = Taking(AlicesBird);
        (await Task.WhenAny(waiting, Task.Delay(Blocked, Ct))).ShouldNotBe(waiting);

        release.SetResult();
        (await holding).IsSuccess.ShouldBeTrue();
        (await waiting.WaitAsync(Granted, Ct)).IsSuccess.ShouldBeTrue();
    }

    [Theory]
    [InlineData("other element")]
    [InlineData("transition with the same identifier")]
    [InlineData("other practitioner")]
    public async Task Run_Should_NotBlock_When_DifferentMasteries(string other)
    {
        var otherMastery = other switch
        {
            "other element" => new MasteryId(Alice, CatalogItem.Pose(Guid.NewGuid())),
            "transition with the same identifier" => new MasteryId(Alice, CatalogItem.Transition(BirdId)),
            _ => new MasteryId(Chloe, CatalogItem.Pose(BirdId)),
        };
        var held = new TaskCompletionSource();
        var release = new TaskCompletionSource();
        var holding = Holding(AlicesBird, held, release.Task);
        await held.Task.WaitAsync(Granted, Ct);

        (await Taking(otherMastery).WaitAsync(Granted, Ct)).IsSuccess.ShouldBeTrue();

        release.SetResult();
        await holding;
    }
}
