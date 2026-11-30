using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Infrastructure.Persistence;
using AcroFunJam.Infrastructure.Persistence.Identity;
using AcroFunJam.Infrastructure.Persistence.Repertoire;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace AcroFunJam.Infrastructure.Tests.Persistence.Repertoire;

/// <summary>
/// Storage of the masteries (story 15, ADR 0043): one row of repertoire.masteries per practitioner and element, a date per declared
/// role; a mastery without role is never stored (M3); the repertoire goes with the account (Q348).
/// </summary>
[Trait("Category", "Integration")]
public sealed class EfMasteryRepositoryTests(PostgreSqlFixture database) : IClassFixture<PostgreSqlFixture>, IAsyncLifetime
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 9, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset Tuesday = Monday.AddDays(1);
    private static readonly CatalogItem Bird = CatalogItem.Pose(Guid.NewGuid());
    private static readonly CatalogItem ThroneToBird = CatalogItem.Transition(Guid.NewGuid());
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private PractitionerId _alice;
    private PractitionerId _chloe;

    public async ValueTask InitializeAsync()
    {
        await using (var context = database.CreateDbContext()) await context.Database.MigrateAsync(Ct);
        _alice = await APractitioner();
        _chloe = await APractitioner();
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;

    private async Task<PractitionerId> APractitioner()
    {
        var userName = $"user-{Guid.NewGuid():N}";
        var user = new ApplicationUser { Id = Guid.NewGuid(), UserName = userName, NormalizedUserName = userName.ToUpperInvariant() };
        await using var context = database.CreateDbContext();
        context.Users.Add(user);
        await context.SaveChangesAsync(Ct);
        return new PractitionerId(user.Id);
    }

    /// <summary>Reads the stored mastery in a new context, changes it and saves it, as a use case does.</summary>
    private async Task Change(PractitionerId practitioner, CatalogItem item, Action<Mastery> change)
    {
        await using var context = database.CreateDbContext();
        var aggregates = new TrackedAggregates();
        var repository = new EfMasteryRepository(context, aggregates);
        var mastery = await repository.Find(new MasteryId(practitioner, item), Ct) ?? Mastery.NotYetDeclared(practitioner, item);
        change(mastery);
        repository.Save(mastery);
        (await UnitOfWorks.For(context, aggregates).SaveChanges(Ct)).IsSuccess.ShouldBeTrue();
        mastery.DomainEvents.ShouldBeEmpty();
    }

    private async Task<Mastery?> Find(PractitionerId practitioner, CatalogItem item)
    {
        await using var context = database.CreateDbContext();
        return await new EfMasteryRepository(context, new TrackedAggregates()).Find(new MasteryId(practitioner, item), Ct);
    }

    private async Task<int> RowsOf(PractitionerId practitioner)
    {
        await using var context = database.CreateDbContext();
        return await context.Set<MasteryRecord>().CountAsync(m => m.PractitionerId == practitioner.Value, Ct);
    }

    [Fact]
    public async Task Find_Should_ReturnNull_When_NoMastery() => (await Find(_alice, Bird)).ShouldBeNull();

    [Fact]
    public async Task Save_Should_PersistRolesAndDates_When_New()
    {
        await Change(_alice, Bird, m => m.Declare(PracticeRole.Flyer, Monday));

        var stored = (await Find(_alice, Bird)).ShouldNotBeNull();
        stored.Roles.ShouldBe([PracticeRole.Flyer]);
        stored.DeclaredAt(PracticeRole.Flyer).ShouldBe(Monday);
    }

    [Fact]
    public async Task Save_Should_AddTheOtherRoleAndKeepTheFirstDate_When_Existing()
    {
        await Change(_alice, Bird, m => m.Declare(PracticeRole.Base, Monday));

        await Change(_alice, Bird, m => m.Declare(PracticeRole.Flyer, Tuesday));

        var stored = (await Find(_alice, Bird)).ShouldNotBeNull();
        stored.Roles.ShouldBe([PracticeRole.Base, PracticeRole.Flyer]);
        stored.DeclaredAt(PracticeRole.Base).ShouldBe(Monday);
        stored.DeclaredAt(PracticeRole.Flyer).ShouldBe(Tuesday);
    }

    [Fact]
    public async Task Save_Should_DeleteRow_When_MasteryHasNoRole()
    {
        await Change(_alice, Bird, m => m.Declare(PracticeRole.Base, Monday));

        await Change(_alice, Bird, m => m.Withdraw(PracticeRole.Base, Tuesday));

        (await Find(_alice, Bird)).ShouldBeNull();
        (await RowsOf(_alice)).ShouldBe(0);
    }

    [Fact]
    public async Task Save_Should_StoreNothing_When_NewMasteryHasNoRole()
    {
        await Change(_alice, Bird, m => m.Withdraw(PracticeRole.Flyer, Monday));

        (await RowsOf(_alice)).ShouldBe(0);
    }

    [Fact]
    public async Task Save_Should_KeepThePoseAndTheTransitionApart_When_TheyShareAnIdentifier()
    {
        var sameId = CatalogItem.Transition(Bird.Id);
        await Change(_alice, Bird, m => m.Declare(PracticeRole.Base, Monday));

        await Change(_alice, sameId, m => m.Declare(PracticeRole.Flyer, Monday));

        (await Find(_alice, Bird)).ShouldNotBeNull().Roles.ShouldBe([PracticeRole.Base]);
        (await Find(_alice, sameId)).ShouldNotBeNull().Roles.ShouldBe([PracticeRole.Flyer]);
    }

    [Fact]
    public async Task MasteriesOf_Should_ReturnOnlyThePractitionersMasteries()
    {
        await Change(_alice, Bird, m => m.Declare(PracticeRole.Base, Monday));
        await Change(_alice, ThroneToBird, m => m.Declare(PracticeRole.Flyer, Monday));
        await Change(_chloe, Bird, m => m.Declare(PracticeRole.Flyer, Monday));

        await using var context = database.CreateDbContext();
        var masteries = await new EfMasteryRepository(context, new TrackedAggregates()).MasteriesOf(_alice, Ct);

        masteries.Select(m => (m.Id, m.Roles.Single())).ShouldBe(
            [(new MasteryId(_alice, Bird), PracticeRole.Base), (new MasteryId(_alice, ThroneToBird), PracticeRole.Flyer)], ignoreOrder: true);
    }

    [Fact]
    public async Task Insert_Should_BeRejected_When_NoRoleDeclared()
    {
        await using var context = database.CreateDbContext();

        var insert = () => context.Database.ExecuteSqlAsync(
            $"INSERT INTO repertoire.masteries (practitioner_id, item_kind, item_id) VALUES ({_alice.Value}, 'pose', {Guid.NewGuid()})", Ct);

        (await insert.ShouldThrowAsync<PostgresException>()).SqlState.ShouldBe(PostgresErrorCodes.CheckViolation);
    }

    [Fact]
    public async Task DeletingAccount_Should_EraseTheRepertoire_When_AccountDeleted()
    {
        await Change(_chloe, Bird, m => m.Declare(PracticeRole.Base, Monday));

        await using (var context = database.CreateDbContext())
            await context.Database.ExecuteSqlAsync($"""delete from identity.users where "Id" = {_chloe.Value}""", Ct);

        (await RowsOf(_chloe)).ShouldBe(0);
    }

    [Fact]
    public async Task Insert_Should_BeRejected_When_ThePractitionerHasNoAccount()
    {
        await using var context = database.CreateDbContext();

        var insert = () => context.Database.ExecuteSqlAsync(
            $"INSERT INTO repertoire.masteries (practitioner_id, item_kind, item_id, base_declared_at) VALUES ({Guid.NewGuid()}, 'pose', {Guid.NewGuid()}, {Monday})",
            Ct);

        (await insert.ShouldThrowAsync<PostgresException>()).SqlState.ShouldBe(PostgresErrorCodes.ForeignKeyViolation);
    }
}
