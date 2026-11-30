using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Domain.Tests.Repertoire;

/// <summary>The practice role of a mastery (story 15, M1, M2): base or flyer, nothing else (spotter is out of scope).</summary>
public sealed class PracticeRoleTests
{
    [Fact]
    public void FromCode_Should_ReturnBase_When_CodeIsBase() => PracticeRole.FromCode("base").Value.ShouldBe(PracticeRole.Base);

    [Fact]
    public void FromCode_Should_ReturnFlyer_When_CodeIsFlyer() => PracticeRole.FromCode("flyer").Value.ShouldBe(PracticeRole.Flyer);

    [Theory]
    [InlineData("spotter")]
    [InlineData("Base")]
    [InlineData("")]
    [InlineData(null)]
    public void FromCode_Should_FailWithUnknownPracticeRole_When_CodeIsUnknown(string? code) =>
        PracticeRole.FromCode(code).Error.ShouldBe(RepertoireErrors.UnknownPracticeRole);

    [Fact]
    public void Code_Should_BeTheStableCode_When_Presented()
    {
        PracticeRole.Base.Code.ShouldBe("base");
        PracticeRole.Flyer.Code.ShouldBe("flyer");
    }
}
