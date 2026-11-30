using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Infrastructure.Persistence;
using AcroFunJam.Infrastructure.Persistence.Contribution;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Tests.Persistence.Contribution;

/// <summary>
/// Storage of the photo proposals (story 11, ADR 0042) and of the log of the sendings (Q327): a decision or a withdrawal is saved only
/// while the proposal is pending in storage (ADR 0022).
/// </summary>
[Trait("Category", "Integration")]
public sealed class EfPosePhotoProposalRepositoryTests(PostgreSqlFixture database) : IClassFixture<PostgreSqlFixture>, IAsyncLifetime
{
    private static readonly DateTimeOffset Now = new(2026, 12, 2, 14, 0, 0, TimeSpan.Zero);
    private static readonly Contributor Alice = new(new ContributorId(Guid.NewGuid()), IsValidator: false);
    private static readonly Contributor Bruno = new(new ContributorId(Guid.NewGuid()), IsValidator: true);
    private static readonly Validator BrunoDeciding = new(Bruno.Id.AsValidator(), CanDecide: true);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        await using var context = database.CreateDbContext();
        await context.Database.MigrateAsync(Ct);
        await context.Set<PosePhotoProposalRecord>().ExecuteDeleteAsync(Ct);
        await context.Set<PhotoSendingRecord>().ExecuteDeleteAsync(Ct);
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    private static PosePhotoProposal AProposal(Contributor? by = null, string? altText = "Bird vue de face", string credit = "Lea Martin")
    {
        by ??= Alice;
        return PosePhotoProposal.Submit(
            new PosePhotoProposalId(Guid.CreateVersion7()), by, new PublishedPoseId(Guid.NewGuid()), posePublished: true, posePhotoCount: 2,
            ProposedPhoto.Create(altText, credit).Value!,
            PhotoFile.Accept(PhotoFormat.Jpeg, PhotoFileSize.Create(3_000_000).Value!, new PhotoDimensions(3000, 4000)).Value!,
            RightsConfirmation.ForPhoto(true, by.Id.AsConfirmingAccount(), Now).Value!, new ContributorPhotoActivity(0, 0), Now).Value!;
    }

    private async Task Save(params PosePhotoProposal[] proposals)
    {
        await using var context = database.CreateDbContext();
        var aggregates = new TrackedAggregates();
        var repository = new EfPosePhotoProposalRepository(context, aggregates);
        foreach (var proposal in proposals) repository.Add(proposal);
        (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).IsSuccess.ShouldBeTrue();
    }

    private async Task<AcroFunJam.Domain.Common.Result<bool>> Change(PosePhotoProposalId id, Action<PosePhotoProposal, EfPosePhotoProposalRepository> change)
    {
        await using var context = database.CreateDbContext();
        var aggregates = new TrackedAggregates();
        var repository = new EfPosePhotoProposalRepository(context, aggregates);
        var proposal = (await repository.GetById(id, Ct)).ShouldNotBeNull();
        change(proposal, repository);
        return await UnitOfWorks.For(context, aggregates).SaveChanges(Ct);
    }

    private async Task<PosePhotoProposal?> Restored(PosePhotoProposalId id)
    {
        await using var context = database.CreateDbContext();
        return await new EfPosePhotoProposalRepository(context, new TrackedAggregates()).GetById(id, Ct);
    }

    [Fact]
    public async Task Update_Should_RoundTrip_When_Pending()
    {
        var proposal = AProposal(altText: null);

        await Save(proposal);

        (await Restored(proposal.Id)).ShouldNotBeNull().ShouldSatisfyAllConditions(
            p => p.Contributor.ShouldBe(Alice.Id),
            p => p.Pose.ShouldBe(proposal.Pose),
            p => p.Proposed.ShouldBe(proposal.Proposed),
            p => p.Dimensions.ShouldBe(new PhotoDimensions(3000, 4000)),
            p => p.Rights.ShouldBe(proposal.Rights),
            p => p.SubmittedAt.ShouldBe(Now),
            p => p.Status.ShouldBe(ProposalStatus.Pending));
    }

    [Fact]
    public async Task Update_Should_RoundTrip_When_AcceptedWithAdjustments()
    {
        var proposal = AProposal();
        await Save(proposal);

        (await Change(proposal.Id, (p, repository) =>
        {
            p.Accept(BrunoDeciding, PhotoAdjustments.Create("", "Léa Martin").Value!, AdjustmentNote.Create("Un accent.").Value, Now.AddDays(1));
            repository.Update(p);
        })).IsSuccess.ShouldBeTrue();

        var acceptance = (await Restored(proposal.Id)).ShouldNotBeNull().Decision.ShouldBeOfType<PosePhotoAcceptance>();
        acceptance.Retained.ShouldBe(new RetainedPhoto(null, PhotoCredit.Create("Léa Martin").Value!));
        acceptance.HasAdjustments.ShouldBeTrue();
        acceptance.Note!.Value.ShouldBe("Un accent.");
        acceptance.By.ShouldBe(BrunoDeciding.Id);
        acceptance.At.ShouldBe(Now.AddDays(1));
    }

    [Fact]
    public async Task Update_Should_RoundTrip_When_Rejected()
    {
        var proposal = AProposal();
        await Save(proposal);
        var reason = RejectionReason.Create("Floue.").Value!;

        await Change(proposal.Id, (p, repository) =>
        {
            p.Reject(BrunoDeciding, reason, Now.AddDays(1));
            repository.Update(p);
        });

        (await Restored(proposal.Id)).ShouldNotBeNull().Decision.ShouldBe(new Rejection(BrunoDeciding.Id, Now.AddDays(1), reason));
    }

    [Fact]
    public async Task Update_Should_RoundTrip_When_PublishedDirectly()
    {
        var proposal = AProposal(Bruno);

        await Save(proposal);

        var restored = (await Restored(proposal.Id)).ShouldNotBeNull();
        restored.Status.ShouldBe(ProposalStatus.Accepted);
        restored.Decision.ShouldBe(proposal.Decision);
    }

    [Fact]
    public async Task Update_Should_Fail_With_ProposalAlreadyDecided_When_DecidedConcurrently()
    {
        var proposal = AProposal();
        await Save(proposal);
        await using var context = database.CreateDbContext();
        var aggregates = new TrackedAggregates();
        var repository = new EfPosePhotoProposalRepository(context, aggregates);
        var stale = (await repository.GetById(proposal.Id, Ct))!;
        await Change(proposal.Id, (p, other) =>
        {
            p.Reject(BrunoDeciding, RejectionReason.Create("Floue.").Value!, Now);
            other.Update(p);
        });

        stale.Accept(BrunoDeciding, PhotoAdjustments.None, null, Now);
        repository.Update(stale);

        (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).Error.ShouldBe(ContributionErrors.ProposalAlreadyDecided);
    }

    [Fact]
    public async Task Remove_Should_DeleteThePendingProposal_When_Withdrawn()
    {
        var proposal = AProposal();
        await Save(proposal);

        (await Change(proposal.Id, (p, repository) =>
        {
            p.Withdraw(Alice.Id, Now);
            repository.Remove(p);
        })).IsSuccess.ShouldBeTrue();

        (await Restored(proposal.Id)).ShouldBeNull();
    }

    [Fact]
    public async Task Remove_Should_Fail_With_ProposalAlreadyDecided_When_AcceptedConcurrently()
    {
        var proposal = AProposal();
        await Save(proposal);
        await using var context = database.CreateDbContext();
        var aggregates = new TrackedAggregates();
        var repository = new EfPosePhotoProposalRepository(context, aggregates);
        var stale = (await repository.GetById(proposal.Id, Ct))!;
        await Change(proposal.Id, (p, other) =>
        {
            p.Accept(BrunoDeciding, PhotoAdjustments.None, null, Now);
            other.Update(p);
        });

        stale.Withdraw(Alice.Id, Now);
        repository.Remove(stale);

        (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).Error.ShouldBe(ContributionErrors.ProposalAlreadyDecided);
        (await Restored(proposal.Id)).ShouldNotBeNull().Status.ShouldBe(ProposalStatus.Accepted);
    }

    [Fact]
    public async Task CountPendingOf_Should_CountOnlyThePendingOfTheContributor()
    {
        var rejected = AProposal();
        rejected.Reject(BrunoDeciding, RejectionReason.Create("Floue.").Value!, Now);
        await Save(AProposal(), AProposal(), rejected, AProposal(new Contributor(new ContributorId(Guid.NewGuid()), false)), AProposal(Bruno));
        await using var context = database.CreateDbContext();
        var repository = new EfPosePhotoProposalRepository(context, new TrackedAggregates());

        (await repository.CountPendingOf(Alice.Id, Ct)).ShouldBe(2);
        (await repository.CountPending(Ct)).ShouldBe(3);
        (await repository.ListPending(Ct)).Count.ShouldBe(3);
        (await repository.ListSubmittedBy(Alice.Id, Ct)).Count.ShouldBe(3);
    }

    [Fact]
    public async Task CountSince_Should_CountTheLastHourOnly_When_SomeSendingsAreOlder()
    {
        await using (var context = database.CreateDbContext())
        {
            var log = new EfPhotoSendingLog(context);
            await log.Record(Alice.Id, Now.AddMinutes(-90), Ct);
            await log.Record(Alice.Id, Now.AddMinutes(-30), Ct);
            await log.Record(Alice.Id, Now.AddMinutes(-10), Ct);
            await log.Record(Bruno.Id, Now.AddMinutes(-10), Ct);
            await context.SaveChangesAsync(Ct);
        }

        await using var reading = database.CreateDbContext();
        (await new EfPhotoSendingLog(reading).CountSince(Alice.Id, Now.AddHours(-1), Ct)).ShouldBe(2);
    }

    [Fact]
    public async Task Record_Should_PurgeTheSendingsPastTheWindow_When_ANewOneIsRecorded()
    {
        await using (var context = database.CreateDbContext())
        {
            await new EfPhotoSendingLog(context).Record(Alice.Id, Now.AddHours(-3), Ct);
            await context.SaveChangesAsync(Ct);
        }

        await using (var context = database.CreateDbContext())
        {
            await new EfPhotoSendingLog(context).Record(Bruno.Id, Now, Ct);
            await context.SaveChangesAsync(Ct);
        }

        await using var reading = database.CreateDbContext();
        (await reading.Set<PhotoSendingRecord>().CountAsync(Ct)).ShouldBe(1);
    }
}
