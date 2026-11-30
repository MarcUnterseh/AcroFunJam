using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.Repertoire;

/// <summary>Only a published pose or transition is declared (story 15, M7): an element missing from the Catalog's answer is not found.</summary>
public sealed class PublishedItemsTests
{
    private static readonly PublishedPose Bird = new(Guid.NewGuid(), PoseName.Create("Bird").Value!);
    private static readonly PublishedTransition BirdToBird = new(Guid.NewGuid(), TransitionName.CreateOptional("Spin").Value, Bird, Bird);
    private static readonly PublishedItems Published = new([Bird], [BirdToBird]);

    [Fact]
    public void Require_Should_Succeed_When_ThePoseIsPublished() =>
        Published.Require(CatalogItem.Pose(Bird.Id)).IsSuccess.ShouldBeTrue();

    [Fact]
    public void Require_Should_Succeed_When_TheTransitionIsPublished() =>
        Published.Require(CatalogItem.Transition(BirdToBird.Id)).IsSuccess.ShouldBeTrue();

    [Fact]
    public void Require_Should_FailWithPoseNotFound_When_ThePoseIsNotPublished() =>
        Published.Require(CatalogItem.Pose(Guid.NewGuid())).Error.ShouldBe(RepertoireErrors.PoseNotFound);

    [Fact]
    public void Require_Should_FailWithTransitionNotFound_When_TheTransitionIsNotPublished() =>
        Published.Require(CatalogItem.Transition(Bird.Id)).Error.ShouldBe(RepertoireErrors.TransitionNotFound);
}
