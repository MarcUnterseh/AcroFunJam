using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.Repertoire;

/// <summary>
/// The repertoire as its practitioner consults it (story 15, M12): each mastered element still published, under its current name,
/// with its practice roles; the poses in catalog order, then the transitions by start pose, end pose and name, the unnamed one first.
/// </summary>
public sealed class PractitionerRepertoireTests
{
    private static readonly DateTimeOffset Monday = new(2026, 11, 30, 9, 0, 0, TimeSpan.Zero);
    private static readonly PractitionerId Alice = new(Guid.Parse("0a000000-0000-0000-0000-000000000001"));

    private static readonly PublishedPose Throne = APose("Throne");
    private static readonly PublishedPose Bird = APose("Bird");
    private static readonly PublishedPose Star = APose("Star");

    private static PublishedPose APose(string name) => new(Guid.NewGuid(), PoseName.Create(name).Value!);

    private static PublishedTransition ATransition(PublishedPose from, PublishedPose to, string? name = null) =>
        new(Guid.NewGuid(), TransitionName.CreateOptional(name).Value, from, to);

    private static Mastery Mastered(CatalogItem item, params PracticeRole[] roles)
    {
        var mastery = Mastery.NotYetDeclared(Alice, item);
        foreach (var role in roles) mastery.Declare(role, Monday);
        return mastery;
    }

    private static Mastery Mastered(PublishedPose pose, params PracticeRole[] roles) => Mastered(CatalogItem.Pose(pose.Id), roles);

    private static Mastery Mastered(PublishedTransition transition, params PracticeRole[] roles) =>
        Mastered(CatalogItem.Transition(transition.Id), roles);

    [Fact]
    public void Present_Should_BeEmpty_When_NoMastery()
    {
        var repertoire = PractitionerRepertoire.Present([], PublishedItems.None);

        repertoire.Poses.ShouldBeEmpty();
        repertoire.Transitions.ShouldBeEmpty();
    }

    [Fact]
    public void Present_Should_OrderPosesInCatalogOrder_When_SeveralPoses()
    {
        var repertoire = PractitionerRepertoire.Present(
            [Mastered(Throne, PracticeRole.Base, PracticeRole.Flyer), Mastered(Bird, PracticeRole.Flyer)],
            new PublishedItems([Throne, Bird], []));

        repertoire.Poses.ShouldBe([
            new MasteredPose(Bird, [PracticeRole.Flyer]),
            new MasteredPose(Throne, [PracticeRole.Base, PracticeRole.Flyer]),
        ]);
    }

    [Fact]
    public void Present_Should_ListPosesBeforeTransitions_When_Both()
    {
        var throneToBird = ATransition(Throne, Bird);

        var repertoire = PractitionerRepertoire.Present(
            [Mastered(throneToBird, PracticeRole.Flyer), Mastered(Bird, PracticeRole.Base)],
            new PublishedItems([Bird], [throneToBird]));

        repertoire.Poses.ShouldBe([new MasteredPose(Bird, [PracticeRole.Base])]);
        repertoire.Transitions.ShouldBe([new MasteredTransition(throneToBird, [PracticeRole.Flyer])]);
    }

    [Fact]
    public void Present_Should_OrderTransitionsByFromPoseThenToPoseThenName_When_Several()
    {
        var starToStar = ATransition(Star, Star, "Ninja Star");
        var throneToBird = ATransition(Throne, Bird);
        var birdToThrone = ATransition(Bird, Throne);
        var throneToStar = ATransition(Throne, Star);
        IEnumerable<PublishedTransition> transitions = [throneToStar, starToStar, throneToBird, birdToThrone];

        var repertoire = PractitionerRepertoire.Present(
            transitions.Select(t => Mastered(t, PracticeRole.Base)), new PublishedItems([], transitions));

        repertoire.Transitions.Select(t => t.Transition).ShouldBe([birdToThrone, starToStar, throneToBird, throneToStar]);
    }

    [Fact]
    public void Present_Should_PutUnnamedFirst_When_SamePoses()
    {
        var named = ATransition(Throne, Bird, "Pop");
        var unnamed = ATransition(Throne, Bird);

        var repertoire = PractitionerRepertoire.Present(
            [Mastered(named, PracticeRole.Base), Mastered(unnamed, PracticeRole.Base)], new PublishedItems([], [named, unnamed]));

        repertoire.Transitions.Select(t => t.Transition).ShouldBe([unnamed, named]);
    }

    [Fact]
    public void Present_Should_UseCurrentName_When_PoseRenamed()
    {
        var renamed = Bird with { Name = PoseName.Create("Folded Leaf").Value! };

        var repertoire = PractitionerRepertoire.Present([Mastered(Bird, PracticeRole.Base)], new PublishedItems([renamed], []));

        repertoire.Poses.Single().Pose.Name.Value.ShouldBe("Folded Leaf");
    }

    [Fact]
    public void Present_Should_LeaveOutItem_When_NoLongerPublished()
    {
        var throneToBird = ATransition(Throne, Bird);

        var repertoire = PractitionerRepertoire.Present(
            [Mastered(Bird, PracticeRole.Base), Mastered(throneToBird, PracticeRole.Base)], PublishedItems.None);

        repertoire.Poses.ShouldBeEmpty();
        repertoire.Transitions.ShouldBeEmpty();
    }

    [Fact]
    public void Present_Should_LeaveOutMastery_When_ItHasNoRole()
    {
        var withdrawn = Mastered(Bird, PracticeRole.Base);
        withdrawn.Withdraw(PracticeRole.Base, Monday);

        PractitionerRepertoire.Present([withdrawn], new PublishedItems([Bird], [])).Poses.ShouldBeEmpty();
    }

    [Fact]
    public void Present_Should_NotTakeATransitionForAPose_When_TheyShareAnIdentifier()
    {
        var sameId = new PublishedPose(Guid.NewGuid(), PoseName.Create("Bird").Value!);

        var repertoire = PractitionerRepertoire.Present(
            [Mastered(CatalogItem.Transition(sameId.Id), PracticeRole.Base)], new PublishedItems([sameId], []));

        repertoire.Poses.ShouldBeEmpty();
    }
}
