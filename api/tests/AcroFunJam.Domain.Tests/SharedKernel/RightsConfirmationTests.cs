using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.SharedKernel;

/// <summary>
/// The confirmation of the rights on a photo (story 10, R9, Q253): mandatory at each addition, kept with who gave it and when,
/// never shown. Shared kernel since story 11 (Q320, ADR 0042): given by a validator adding a photo, or by a contributor proposing one.
/// </summary>
public sealed class RightsConfirmationTests
{
    private static readonly Guid BrunoAccount = Guid.Parse("0b000000-0000-0000-0000-000000000001");
    private static readonly ConfirmingAccountId Bruno = new(BrunoAccount);
    private static readonly DateTimeOffset On21November = new(2026, 11, 21, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void ForPhoto_Should_KeepWhoConfirmedAndWhen_When_TheBoxIsTicked()
    {
        var confirmation = RightsConfirmation.ForPhoto(true, Bruno, On21November).Value!;

        confirmation.ConfirmedBy.ShouldBe(Bruno);
        confirmation.ConfirmedAt.ShouldBe(On21November);
    }

    [Fact]
    public void ForPhoto_Should_FailWithRightsConfirmationRequired_When_TheBoxIsNotTicked()
    {
        RightsConfirmation.ForPhoto(false, Bruno, On21November).Error.ShouldBe(PhotoContentErrors.RightsConfirmationRequired);
    }

    [Fact]
    public void AsConfirmingAccount_Should_KeepTheAccount_When_FromCatalogManagerId()
    {
        new CatalogManagerId(BrunoAccount).AsConfirmingAccount().ShouldBe(Bruno);
    }

    [Fact]
    public void AsConfirmingAccount_Should_KeepTheAccount_When_FromContributorId()
    {
        new ContributorId(BrunoAccount).AsConfirmingAccount().ShouldBe(Bruno);
    }

    [Fact]
    public void ForPhoto_Should_KeepTheConfirmingAccountAndDate_When_ConfirmedByAContributor()
    {
        var alice = new ContributorId(Guid.NewGuid());

        var confirmation = RightsConfirmation.ForPhoto(true, alice.AsConfirmingAccount(), On21November).Value!;

        confirmation.ShouldBe(new RightsConfirmation(alice.AsConfirmingAccount(), On21November));
    }
}
