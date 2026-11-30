using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Domain.Tests.Contribution;

/// <summary>The limits of a contributor proposing photos (story 11, P10, P26, Q317, Q327): 10 pending, 20 sendings per hour.</summary>
public sealed class PhotoProposalLimitsTests
{
    [Fact]
    public void RefusalFor_Should_BeNone_When_NinePendingAndNineteenSent()
    {
        PhotoProposalLimits.RefusalFor(new ContributorPhotoActivity(Pending: 9, SentInWindow: 19)).ShouldBeNull();
    }

    [Fact]
    public void RefusalFor_Should_Be_PendingLimitReached_When_TenPending()
    {
        PhotoProposalLimits.RefusalFor(new ContributorPhotoActivity(Pending: 10, SentInWindow: 10))
            .ShouldBe(ContributionErrors.PendingPhotoProposalsLimitReached);
    }

    [Fact]
    public void RefusalFor_Should_Be_SendingCeilingReached_When_TwentySentInTheWindow()
    {
        PhotoProposalLimits.RefusalFor(new ContributorPhotoActivity(Pending: 8, SentInWindow: 20))
            .ShouldBe(ContributionErrors.PhotoSendingCeilingReached);
    }

    [Fact]
    public void Limits_Should_Be_TenPendingAndTwentySendingsPerHour()
    {
        PhotoProposalLimits.MaxPendingPerContributor.ShouldBe(10);
        PhotoProposalLimits.MaxSendingsPerHour.ShouldBe(20);
        PhotoProposalLimits.SendingWindow.ShouldBe(TimeSpan.FromHours(1));
    }
}
