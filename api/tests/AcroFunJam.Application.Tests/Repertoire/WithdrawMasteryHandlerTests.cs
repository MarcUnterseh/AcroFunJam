using AcroFunJam.Application.Repertoire.WithdrawMastery;
using AcroFunJam.Application.Tests.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Tests.Repertoire;

/// <summary>Withdrawing a mastery for one role (story 15, M3, M4, ADR 0043): without reading the Catalog, under the lock of the mastery.</summary>
public sealed class WithdrawMasteryHandlerTests
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 9, 0, 0, TimeSpan.Zero);
    private static readonly PractitionerId Alice = new(Guid.Parse("0a000000-0000-0000-0000-000000000001"));
    private static readonly CatalogItem Bird = CatalogItem.Pose(Guid.NewGuid());
    private static readonly MasteryId AlicesBird = new(Alice, Bird);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly FakeMasteryLock _lock = new();
    private readonly FakeMasteries _masteries;
    private readonly FakePublishedCatalogItems _catalog = new();
    private readonly FakeUnitOfWork _unitOfWork = new();

    public WithdrawMasteryHandlerTests() => _masteries = new FakeMasteries { Lock = _lock };

    private void Mastered(params PracticeRole[] roles) =>
        _masteries.Stored[AlicesBird] = Mastery.Rehydrate(AlicesBird, roles.Select(role => new RoleDeclaration(role, Monday)));

    private Task<Result<bool>> Withdraw(PracticeRole role) =>
        new WithdrawMasteryHandler(_masteries, _lock, _unitOfWork, new MovableClock(Monday.AddDays(1)))
            .Handle(new WithdrawMastery(Alice, Bird, role), Ct);

    [Fact]
    public async Task Handle_Should_KeepOtherRole_When_OneRoleWithdrawn()
    {
        Mastered(PracticeRole.Base, PracticeRole.Flyer);

        (await Withdraw(PracticeRole.Flyer)).IsSuccess.ShouldBeTrue();

        _masteries.Stored[AlicesBird].Roles.ShouldBe([PracticeRole.Base]);
        _unitOfWork.Saves.ShouldBe(1);
    }

    [Fact]
    public async Task Handle_Should_RemoveMastery_When_LastRoleWithdrawn()
    {
        Mastered(PracticeRole.Base);

        (await Withdraw(PracticeRole.Base)).IsSuccess.ShouldBeTrue();

        _masteries.Stored.ShouldNotContainKey(AlicesBird);
    }

    [Fact]
    public async Task Handle_Should_SucceedWithoutChange_When_NoMastery()
    {
        (await Withdraw(PracticeRole.Flyer)).IsSuccess.ShouldBeTrue();

        _masteries.Stored.ShouldBeEmpty();
        _masteries.Saved.ShouldAllBe(m => m.DomainEvents.Count == 0);
    }

    [Fact]
    public async Task Handle_Should_NotReadTheCatalog_When_Withdrawing()
    {
        Mastered(PracticeRole.Base);

        await Withdraw(PracticeRole.Base);

        _catalog.Questions.ShouldBeEmpty();
        _lock.Locked.ShouldBe([AlicesBird]);
        _masteries.FindsInsideLock.ShouldBe([true]);
    }
}
