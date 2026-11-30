using AcroFunJam.Application.Repertoire.GetMyRepertoire;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Repertoire;

/// <summary>Consulting one's repertoire (story 15, M12, M13): one's own masteries, described by the Catalog in one batch.</summary>
public sealed class GetMyRepertoireHandlerTests
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 9, 0, 0, TimeSpan.Zero);
    private static readonly PractitionerId Alice = new(Guid.Parse("0a000000-0000-0000-0000-000000000001"));
    private static readonly PractitionerId Chloe = new(Guid.Parse("0a000000-0000-0000-0000-000000000002"));
    private static readonly PublishedPose Bird = new(Guid.NewGuid(), PoseName.Create("Bird").Value!);
    private static readonly PublishedPose Throne = new(Guid.NewGuid(), PoseName.Create("Throne").Value!);
    private static readonly PublishedTransition ThroneToBird = new(Guid.NewGuid(), null, Throne, Bird);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly FakeMasteries _masteries = new();
    private readonly FakePublishedCatalogItems _catalog = new();

    public GetMyRepertoireHandlerTests()
    {
        _catalog.Poses.AddRange([Bird, Throne]);
        _catalog.Transitions.Add(ThroneToBird);
    }

    private void Masters(PractitionerId practitioner, CatalogItem item, PracticeRole role)
    {
        var id = new MasteryId(practitioner, item);
        _masteries.Stored[id] = Mastery.Rehydrate(id, [new RoleDeclaration(role, Monday)]);
    }

    private Task<Result<PractitionerRepertoire>> Consult(PractitionerId practitioner) =>
        new GetMyRepertoireHandler(_masteries, _catalog).Handle(new GetMyRepertoire(practitioner), Ct);

    [Fact]
    public async Task Handle_Should_ReturnEmptyRepertoire_When_NothingDeclared()
    {
        var repertoire = (await Consult(Alice)).Value.ShouldNotBeNull();

        repertoire.Poses.ShouldBeEmpty();
        repertoire.Transitions.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_DescribeItemsInOneBatch_When_SeveralMasteries()
    {
        Masters(Alice, CatalogItem.Pose(Throne.Id), PracticeRole.Base);
        Masters(Alice, CatalogItem.Pose(Bird.Id), PracticeRole.Flyer);
        Masters(Alice, CatalogItem.Transition(ThroneToBird.Id), PracticeRole.Flyer);

        var repertoire = (await Consult(Alice)).Value.ShouldNotBeNull();

        _catalog.Questions.ShouldHaveSingleItem().Count.ShouldBe(3);
        repertoire.Poses.Select(p => p.Pose).ShouldBe([Bird, Throne]);
        repertoire.Transitions.ShouldBe([new MasteredTransition(ThroneToBird, [PracticeRole.Flyer])]);
    }

    [Fact]
    public async Task Handle_Should_PresentOnlyTheMasteriesOfThePractitioner_When_OthersHaveSome()
    {
        Masters(Chloe, CatalogItem.Pose(Bird.Id), PracticeRole.Base);

        (await Consult(Alice)).Value.ShouldNotBeNull().Poses.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_Fail_When_CatalogIsUnavailable()
    {
        Masters(Alice, CatalogItem.Pose(Bird.Id), PracticeRole.Base);
        var unavailable = new Error("catalog.unavailable", "Le catalogue ne répond pas.");
        _catalog.Failure = unavailable;

        (await Consult(Alice)).Error.ShouldBe(unavailable);
    }
}
