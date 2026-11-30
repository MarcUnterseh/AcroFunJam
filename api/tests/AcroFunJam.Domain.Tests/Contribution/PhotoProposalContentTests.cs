using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.Contribution;

/// <summary>
/// The texts of a proposed photo and the adjustments of a validator (story 11, P6, P14, Q323): the alternative text and the credit
/// only, with the content rules of a photo (story 10), compared once normalised.
/// </summary>
public sealed class PhotoProposalContentTests
{
    private static ProposedPhoto Proposed(string? altText = "Bird vue de face", string? credit = "Lea Martin") =>
        ProposedPhoto.Create(altText, credit).Value!;

    // --- ProposedPhoto ------------------------------------------------------------------------

    [Fact]
    public void Create_Should_NormaliseAltTextAndCredit_When_SuperfluousSpaces()
    {
        var proposed = ProposedPhoto.Create("   Bird   vue de face  ", "   Léa   Martin  ").Value!;

        proposed.AltText!.Value.ShouldBe("Bird vue de face");
        proposed.Credit.Value.ShouldBe("Léa Martin");
    }

    [Fact]
    public void Create_Should_HaveNoAltText_When_AltTextIsBlank()
    {
        ProposedPhoto.Create("    ", "Léa Martin").Value!.AltText.ShouldBeNull();
    }

    [Theory]
    [InlineData(null, "photo.credit-required")]
    [InlineData("Auteur inconnu", "photo.credit-not-an-author")]
    public void Create_Should_FollowTheCreditRules_When_TheCreditIsInvalid(string? credit, string code)
    {
        ProposedPhoto.Create("Bird", credit).Error!.Code.ShouldBe(code);
    }

    [Fact]
    public void Create_Should_FailWithAltTextTooLong_When_AltTextHas201Characters()
    {
        ProposedPhoto.Create(new string('a', 201), "Léa Martin").Error.ShouldBe(PhotoContentErrors.AltTextTooLong);
    }

    // --- PhotoAdjustments ---------------------------------------------------------------------

    [Fact]
    public void Create_Should_KeepEverything_When_NoAdjustmentGiven()
    {
        var adjustments = PhotoAdjustments.Create(altText: null, credit: null).Value!;

        adjustments.ShouldBe(PhotoAdjustments.None);
        Proposed().Retain(adjustments).ShouldBe(RetainedPhoto.As(Proposed()));
    }

    [Fact]
    public void Create_Should_RemoveTheAltText_When_AdjustedAltTextIsBlank()
    {
        var adjustments = PhotoAdjustments.Create(altText: "  ", credit: null).Value!;

        adjustments.AdjustsAltText.ShouldBeTrue();
        Proposed().Retain(adjustments).AltText.ShouldBeNull();
    }

    [Fact]
    public void Create_Should_Fail_With_CreditRequired_When_AdjustedCreditIsBlank()
    {
        PhotoAdjustments.Create(altText: null, credit: "   ").Error.ShouldBe(PhotoContentErrors.CreditRequired);
    }

    [Fact]
    public void Create_Should_Fail_With_AltTextTooLong_When_AdjustedAltTextHas201Characters()
    {
        PhotoAdjustments.Create(altText: new string('a', 201), credit: null).Error.ShouldBe(PhotoContentErrors.AltTextTooLong);
    }

    [Fact]
    public void Create_Should_Fail_With_CreditNotAnAuthor_When_AdjustedCreditIsInconnu()
    {
        PhotoAdjustments.Create(altText: null, credit: "Inconnu").Error.ShouldBe(PhotoContentErrors.CreditNotAnAuthor);
    }

    [Fact]
    public void Retain_Should_ReplaceTheAdjustedValues_When_TheValidatorCorrectsThem()
    {
        var retained = Proposed().Retain(PhotoAdjustments.Create("Bird : la base allongée", "Léa Martin").Value!);

        retained.AltText!.Value.ShouldBe("Bird : la base allongée");
        retained.Credit.Value.ShouldBe("Léa Martin");
    }

    // --- RetainedPhoto.AdjustmentsFrom ----------------------------------------------------------

    [Fact]
    public void AdjustmentsFrom_Should_BeEmpty_When_CorrectionDiffersOnlyBySpaces()
    {
        var proposed = Proposed();

        var retained = proposed.Retain(PhotoAdjustments.Create(altText: null, credit: "   Lea   Martin  ").Value!);

        retained.AdjustmentsFrom(proposed).ShouldBeEmpty();
        retained.IsAdjustedFrom(proposed).ShouldBeFalse();
    }

    [Fact]
    public void AdjustmentsFrom_Should_ListTheCredit_When_OnlyAnAccentIsAdded()
    {
        var proposed = Proposed();

        var retained = proposed.Retain(PhotoAdjustments.Create(altText: null, credit: "Léa Martin").Value!);

        retained.AdjustmentsFrom(proposed).ShouldBe([new PhotoCreditAdjustment(proposed.Credit, PhotoCredit.Create("Léa Martin").Value!)]);
        retained.IsAdjustedFrom(proposed).ShouldBeTrue();
    }

    [Fact]
    public void AdjustmentsFrom_Should_ListTheAltTextAsRemoved_When_Removed()
    {
        var proposed = Proposed();

        var retained = proposed.Retain(PhotoAdjustments.Create(altText: "", credit: null).Value!);

        IReadOnlyList<PhotoFieldAdjustment> expected = [new AltTextAdjustment(proposed.AltText, Retained: null)];
        retained.AdjustmentsFrom(proposed).ShouldBe(expected);
    }

    [Fact]
    public void AdjustmentsFrom_Should_ListTheAltTextThenTheCredit_When_BothAreCorrected()
    {
        var proposed = Proposed();

        var retained = proposed.Retain(PhotoAdjustments.Create("Bird de face", "Léa Martin").Value!);

        retained.AdjustmentsFrom(proposed).Select(a => a.GetType()).ShouldBe([typeof(AltTextAdjustment), typeof(PhotoCreditAdjustment)]);
    }
}
