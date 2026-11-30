using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Domain.Tests.Repertoire;

/// <summary>
/// The mastery of an element by a practitioner (story 15, ADR 0043): its practice roles, declared and withdrawn independently (M1,
/// M3); declaring again or withdrawing what is absent changes nothing and raises nothing (M4, Q343).
/// </summary>
public sealed class MasteryTests
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 9, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset Tuesday = Monday.AddDays(1);
    private static readonly PractitionerId Alice = new(Guid.Parse("0a000000-0000-0000-0000-000000000001"));
    private static readonly CatalogItem Bird = CatalogItem.Pose(Guid.Parse("0b000000-0000-0000-0000-000000000001"));
    private static readonly CatalogItem ThroneToBird = CatalogItem.Transition(Guid.Parse("0c000000-0000-0000-0000-000000000001"));

    private static Mastery OfBird() => Mastery.NotYetDeclared(Alice, Bird);

    private static Mastery DeclaredIn(params PracticeRole[] roles)
    {
        var mastery = OfBird();
        foreach (var role in roles) mastery.Declare(role, Monday);
        mastery.ClearDomainEvents();
        return mastery;
    }

    [Fact]
    public void NotYetDeclared_Should_HaveNoRole_When_Created()
    {
        var mastery = OfBird();

        mastery.HasNoRole.ShouldBeTrue();
        mastery.Roles.ShouldBeEmpty();
        mastery.Id.ShouldBe(new MasteryId(Alice, Bird));
    }

    [Fact]
    public void Declare_Should_CoverOnlyBase_When_FirstDeclaredInBase()
    {
        var mastery = OfBird();

        mastery.Declare(PracticeRole.Base, Monday);

        mastery.Covers(PracticeRole.Base).ShouldBeTrue();
        mastery.Covers(PracticeRole.Flyer).ShouldBeFalse();
        mastery.HasNoRole.ShouldBeFalse();
    }

    [Fact]
    public void Declare_Should_RaiseMasteryDeclared_When_RoleNotYetDeclared()
    {
        var mastery = OfBird();

        mastery.Declare(PracticeRole.Flyer, Monday);

        mastery.DomainEvents.ShouldBe([new MasteryDeclared(Alice, Bird, PracticeRole.Flyer, Monday)]);
        mastery.DeclaredAt(PracticeRole.Flyer).ShouldBe(Monday);
    }

    [Fact]
    public void Declare_Should_CoverBothRoles_When_FlyerDeclaredAfterBase()
    {
        var mastery = DeclaredIn(PracticeRole.Base);

        mastery.Declare(PracticeRole.Flyer, Tuesday);

        mastery.Roles.ShouldBe([PracticeRole.Base, PracticeRole.Flyer]);
    }

    [Fact]
    public void Roles_Should_ListBaseThenFlyer_When_FlyerDeclaredFirst()
    {
        var mastery = DeclaredIn(PracticeRole.Flyer, PracticeRole.Base);

        mastery.Roles.ShouldBe([PracticeRole.Base, PracticeRole.Flyer]);
    }

    [Fact]
    public void Declare_Should_ChangeNothingAndRaiseNoEvent_When_RoleAlreadyDeclared()
    {
        var mastery = DeclaredIn(PracticeRole.Base);

        mastery.Declare(PracticeRole.Base, Tuesday);

        mastery.DomainEvents.ShouldBeEmpty();
        mastery.DeclaredAt(PracticeRole.Base).ShouldBe(Monday);
        mastery.Roles.ShouldBe([PracticeRole.Base]);
    }

    [Fact]
    public void Withdraw_Should_KeepBase_When_FlyerWithdrawn()
    {
        var mastery = DeclaredIn(PracticeRole.Base, PracticeRole.Flyer);

        mastery.Withdraw(PracticeRole.Flyer, Tuesday);

        mastery.Roles.ShouldBe([PracticeRole.Base]);
        mastery.DeclaredAt(PracticeRole.Flyer).ShouldBeNull();
    }

    [Fact]
    public void Withdraw_Should_RaiseMasteryWithdrawalRecorded_When_RoleDeclared()
    {
        var mastery = DeclaredIn(PracticeRole.Base, PracticeRole.Flyer);

        mastery.Withdraw(PracticeRole.Flyer, Tuesday);

        mastery.DomainEvents.ShouldBe([new MasteryWithdrawalRecorded(Alice, Bird, PracticeRole.Flyer, Tuesday)]);
    }

    [Fact]
    public void Withdraw_Should_LeaveNoRole_When_LastRoleWithdrawn()
    {
        var mastery = DeclaredIn(PracticeRole.Base);

        mastery.Withdraw(PracticeRole.Base, Tuesday);

        mastery.HasNoRole.ShouldBeTrue();
    }

    [Fact]
    public void Withdraw_Should_ChangeNothingAndRaiseNoEvent_When_RoleNotDeclared()
    {
        var mastery = DeclaredIn(PracticeRole.Base);

        mastery.Withdraw(PracticeRole.Flyer, Tuesday);

        mastery.DomainEvents.ShouldBeEmpty();
        mastery.Roles.ShouldBe([PracticeRole.Base]);
    }

    [Fact]
    public void Declare_Should_ConcernOnlyTheTransition_When_ItemIsATransition()
    {
        var mastery = Mastery.NotYetDeclared(Alice, ThroneToBird);

        mastery.Declare(PracticeRole.Base, Monday);

        mastery.Id.Item.ShouldBe(ThroneToBird);
        mastery.DomainEvents.ShouldBe([new MasteryDeclared(Alice, ThroneToBird, PracticeRole.Base, Monday)]);
    }

    [Fact]
    public void Rehydrate_Should_RestoreTheDeclarations_When_LoadedFromStorage()
    {
        var mastery = Mastery.Rehydrate(new MasteryId(Alice, Bird), [new RoleDeclaration(PracticeRole.Flyer, Monday)]);

        mastery.Roles.ShouldBe([PracticeRole.Flyer]);
        mastery.DeclaredAt(PracticeRole.Flyer).ShouldBe(Monday);
        mastery.DomainEvents.ShouldBeEmpty();
    }
}
