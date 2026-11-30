using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Infrastructure.ContextIntegration;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Tests.ContextIntegration;

/// <summary>
/// The reservation of a photo proposal (story 11, ADR 0042): the submissions of a contributor wait for each other (10 pending, 20
/// sendings), and every change of the photos of a pose (an acceptance, a direct publication, an addition by a validator) waits for the
/// others on the same pose (5 photos).
/// </summary>
[Trait("Category", "Integration")]
public sealed class PgPhotoProposalReservationTests(PostgreSqlFixture database) : IClassFixture<PostgreSqlFixture>, IAsyncLifetime
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;
    private static readonly TimeSpan Granted = TimeSpan.FromSeconds(10);
    private static readonly TimeSpan Blocked = TimeSpan.FromMilliseconds(500);

    private static readonly ContributorId Alice = new(Guid.NewGuid());
    private static readonly PublishedPoseId Bird = new(Guid.NewGuid());
    private static readonly PublishedPoseId Throne = new(Guid.NewGuid());

    public async ValueTask InitializeAsync()
    {
        await using var context = database.CreateDbContext();
        await context.Database.MigrateAsync(Ct);
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    private async Task<Result<bool>> Holding(Func<PgPhotoProposalReservation, Func<CancellationToken, Task<Result<bool>>>, Task<Result<bool>>> run, TaskCompletionSource held, Task release)
    {
        await using var context = database.CreateDbContext();
        return await run(new PgPhotoProposalReservation(context), async _ =>
        {
            held.SetResult();
            await release;
            return Result<bool>.Success(true);
        });
    }

    private async Task<Result<bool>> Taking(Func<PgPhotoProposalReservation, Func<CancellationToken, Task<Result<bool>>>, Task<Result<bool>>> run)
    {
        await using var context = database.CreateDbContext();
        return await run(new PgPhotoProposalReservation(context), _ => Task.FromResult(Result<bool>.Success(true)));
    }

    private static async Task ShouldWait(Task<Result<bool>> holding, TaskCompletionSource release, Task<Result<bool>> waiting)
    {
        (await Task.WhenAny(waiting, Task.Delay(Blocked, Ct))).ShouldNotBe(waiting);
        release.SetResult();
        (await holding).IsSuccess.ShouldBeTrue();
        (await waiting.WaitAsync(Granted, Ct)).IsSuccess.ShouldBeTrue();
    }

    [Fact]
    public async Task Run_Should_SerializeTwoSubmissionsOfTheSameContributor_When_NinePending()
    {
        var held = new TaskCompletionSource();
        var release = new TaskCompletionSource();
        var holding = Holding((r, w) => r.Run(Alice, Bird, w, Ct), held, release.Task);
        await held.Task.WaitAsync(Granted, Ct);

        await ShouldWait(holding, release, Taking((r, w) => r.Run(Alice, Throne, w, Ct)));
    }

    [Fact]
    public async Task Run_Should_NotWait_When_AnotherContributorProposesForAnotherPose()
    {
        var held = new TaskCompletionSource();
        var release = new TaskCompletionSource();
        var holding = Holding((r, w) => r.Run(Alice, Bird, w, Ct), held, release.Task);
        await held.Task.WaitAsync(Granted, Ct);

        (await Taking((r, w) => r.Run(new ContributorId(Guid.NewGuid()), Throne, w, Ct)).WaitAsync(Granted, Ct)).IsSuccess.ShouldBeTrue();

        release.SetResult();
        await holding;
    }

    [Fact]
    public async Task RunForPose_Should_SerializeAnAcceptanceWithADirectAddition_When_PoseHasFourPhotos()
    {
        var held = new TaskCompletionSource();
        var release = new TaskCompletionSource();
        var holding = Holding((r, w) => r.RunForPose(Bird, w, Ct), held, release.Task);
        await held.Task.WaitAsync(Granted, Ct);

        await using var context = database.CreateDbContext();
        var adding = new PgPosePhotosLock(context).Run(new PoseId(Bird.Value), _ => Task.FromResult(Result<bool>.Success(true)), Ct);

        await ShouldWait(holding, release, adding);
    }

    [Fact]
    public async Task RunForPose_Should_WaitForASubmissionOnTheSamePose_When_ItPublishesDirectly()
    {
        var held = new TaskCompletionSource();
        var release = new TaskCompletionSource();
        var holding = Holding((r, w) => r.Run(Alice, Bird, w, Ct), held, release.Task);
        await held.Task.WaitAsync(Granted, Ct);

        await ShouldWait(holding, release, Taking((r, w) => r.RunForPose(Bird, w, Ct)));
    }
}
