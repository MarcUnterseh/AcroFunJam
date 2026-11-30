using AcroFunJam.Application.Repertoire.DeclareMastery;
using AcroFunJam.Application.Tests.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Repertoire;

/// <summary>Declaring a mastery (story 15, M1, M2, M4, M7, ADR 0043): a published element only, under the lock of the mastery.</summary>
public sealed class DeclareMasteryHandlerTests
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 9, 0, 0, TimeSpan.Zero);
    private static readonly PractitionerId Alice = new(Guid.Parse("0a000000-0000-0000-0000-000000000001"));
    private static readonly PublishedPose Bird = new(Guid.NewGuid(), PoseName.Create("Bird").Value!);
    private static readonly PublishedPose Throne = new(Guid.NewGuid(), PoseName.Create("Throne").Value!);
    private static readonly PublishedTransition ThroneToBird = new(Guid.NewGuid(), null, Throne, Bird);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly FakeMasteryLock _lock = new();
    private readonly FakeMasteries _masteries;
    private readonly FakePublishedCatalogItems _catalog = new();
    private readonly FakeUnitOfWork _unitOfWork = new();
    private readonly MovableClock _clock = new(Monday);

    public DeclareMasteryHandlerTests()
    {
        _masteries = new FakeMasteries { Lock = _lock };
        _catalog.Poses.AddRange([Bird, Throne]);
        _catalog.Transitions.Add(ThroneToBird);
    }

    private Task<Result<bool>> Declare(CatalogItem item, PracticeRole role) =>
        new DeclareMasteryHandler(_masteries, _lock, _catalog, _unitOfWork, _clock).Handle(new DeclareMastery(Alice, item, role), Ct);

    private Mastery Stored(CatalogItem item) => _masteries.Stored[new MasteryId(Alice, item)];

    [Fact]
    public async Task Handle_Should_SaveMasteryInBase_When_PoseIsPublished()
    {
        (await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Base)).IsSuccess.ShouldBeTrue();

        Stored(CatalogItem.Pose(Bird.Id)).Roles.ShouldBe([PracticeRole.Base]);
        Stored(CatalogItem.Pose(Bird.Id)).DeclaredAt(PracticeRole.Base).ShouldBe(Monday);
        _unitOfWork.Saves.ShouldBe(1);
    }

    [Fact]
    public async Task Handle_Should_SaveMasteryOfTheTransition_When_TransitionIsPublished()
    {
        (await Declare(CatalogItem.Transition(ThroneToBird.Id), PracticeRole.Flyer)).IsSuccess.ShouldBeTrue();

        Stored(CatalogItem.Transition(ThroneToBird.Id)).Roles.ShouldBe([PracticeRole.Flyer]);
        _masteries.Stored.Count.ShouldBe(1);
    }

    [Fact]
    public async Task Handle_Should_FailWithPoseNotFound_When_PoseIsNotPublished()
    {
        (await Declare(CatalogItem.Pose(Guid.NewGuid()), PracticeRole.Base)).Error.ShouldBe(RepertoireErrors.PoseNotFound);

        _masteries.Saved.ShouldBeEmpty();
        _unitOfWork.Saves.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_FailWithTransitionNotFound_When_TransitionIsNotPublished()
    {
        (await Declare(CatalogItem.Transition(Guid.NewGuid()), PracticeRole.Base)).Error.ShouldBe(RepertoireErrors.TransitionNotFound);

        _masteries.Saved.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_AddRoleToExistingMastery_When_OtherRoleDeclared()
    {
        await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Base);
        _clock.Advance(TimeSpan.FromDays(1));

        await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Flyer);

        Stored(CatalogItem.Pose(Bird.Id)).Roles.ShouldBe([PracticeRole.Base, PracticeRole.Flyer]);
        Stored(CatalogItem.Pose(Bird.Id)).DeclaredAt(PracticeRole.Base).ShouldBe(Monday);
    }

    [Fact]
    public async Task Handle_Should_SucceedWithoutSavingChange_When_AlreadyDeclared()
    {
        await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Base);
        Stored(CatalogItem.Pose(Bird.Id)).ClearDomainEvents();
        _clock.Advance(TimeSpan.FromDays(1));

        (await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Base)).IsSuccess.ShouldBeTrue();

        Stored(CatalogItem.Pose(Bird.Id)).DeclaredAt(PracticeRole.Base).ShouldBe(Monday);
        _masteries.Saved.Last().DomainEvents.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_DecideInsideTheMasteryLock_When_Declaring()
    {
        await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Base);

        _lock.Locked.ShouldBe([new MasteryId(Alice, CatalogItem.Pose(Bird.Id))]);
        _masteries.FindsInsideLock.ShouldBe([true]);
    }

    [Fact]
    public async Task Handle_Should_Fail_When_CatalogIsUnavailable()
    {
        var unavailable = new Error("catalog.unavailable", "Le catalogue ne répond pas.");
        _catalog.Failure = unavailable;

        (await Declare(CatalogItem.Pose(Bird.Id), PracticeRole.Base)).Error.ShouldBe(unavailable);

        _masteries.Saved.ShouldBeEmpty();
    }
}
