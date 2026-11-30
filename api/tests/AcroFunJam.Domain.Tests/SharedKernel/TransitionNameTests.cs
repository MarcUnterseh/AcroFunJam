using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.SharedKernel;

/// <summary>The optional name of a transition (story 7, R8, ADR 0028): the rules of a pose name, but absent is allowed.</summary>
public sealed class TransitionNameTests
{
    [Fact]
    public void CreateOptional_Should_KeepTheName_When_ItIsValid()
    {
        TransitionName.CreateOptional("Ninja Star").Value!.Value.ShouldBe("Ninja Star");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void CreateOptional_Should_GiveNoName_When_TheNameIsMissingOrOnlySpaces(string? raw)
    {
        var name = TransitionName.CreateOptional(raw);

        name.IsSuccess.ShouldBeTrue();
        name.Value.ShouldBeNull();
    }

    [Fact]
    public void CreateOptional_Should_RemoveSuperfluousSpaces_When_TheNameHasSome()
    {
        TransitionName.CreateOptional("  Ninja    Star ").Value!.Value.ShouldBe("Ninja Star");
    }

    [Fact]
    public void CreateOptional_Should_AcceptTheName_When_ItHasTheMaximumLength()
    {
        TransitionName.CreateOptional(new string('x', TransitionName.MaxLength)).IsSuccess.ShouldBeTrue();
    }

    [Fact]
    public void CreateOptional_Should_FailWithNameTooLong_When_TheNameIsLongerThanTheMaximum()
    {
        TransitionName.CreateOptional(new string('x', TransitionName.MaxLength + 1)).Error.ShouldBe(TransitionContentErrors.NameTooLong);
    }

    /// <summary>Q107: a name made only of punctuation is refused, not read as « no name ».</summary>
    [Fact]
    public void CreateOptional_Should_FailWithNameWithoutLetterOrDigit_When_TheNameIsOnlyPunctuation()
    {
        TransitionName.CreateOptional("---").Error.ShouldBe(TransitionContentErrors.NameWithoutLetterOrDigit);
    }

    [Fact]
    public void Key_Should_BeTheSame_When_TwoNamesDifferOnlyByCaseAccentsOrHyphens()
    {
        TransitionName.CreateOptional("ninja-star").Value!.Key.ShouldBe(TransitionName.CreateOptional("NINJA STAR").Value!.Key);
        TransitionName.CreateOptional("Étoile").Value!.Key.ShouldBe(TransitionName.CreateOptional("etoile").Value!.Key);
    }

    [Fact]
    public void Key_Should_Differ_When_TheNamesDiffer()
    {
        TransitionName.CreateOptional("Ninja Star").Value!.Key.ShouldNotBe(TransitionName.CreateOptional("Catherine's Wheel").Value!.Key);
    }

    private static TransitionName? Named(string? name) => TransitionName.CreateOptional(name).Value;

    /// <summary>
    /// The order of the names of the transitions between the same poses (story 7 C3, story 15 M12): the unnamed one first, then the
    /// comparison key, then the exact spelling, so that the order is total.
    /// </summary>
    [Fact]
    public void CatalogOrder_Should_CompareKeyThenExactName_When_NamesDiffer()
    {
        var order = TransitionName.CatalogOrder;

        order.Compare(Named("ninja star"), Named("Pop")).ShouldBeLessThan(0);
        order.Compare(Named("Ninja Star"), Named("ninja star")).ShouldBeLessThan(0);
        order.Compare(Named("Ninja Star"), Named("Ninja Star")).ShouldBe(0);
        order.Compare(null, Named("Ninja Star")).ShouldBeLessThan(0);
        order.Compare(Named("Ninja Star"), null).ShouldBeGreaterThan(0);
        order.Compare(null, null).ShouldBe(0);
    }
}
