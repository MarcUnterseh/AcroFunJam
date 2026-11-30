using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// The limits of a contributor proposing photos (story 11, Q317, Q327, ADR 0042): 10 photo proposals pending at most, and 20 sendings
/// per account within a sliding hour, even withdrawn ones. Validators included (« par compte »).
/// </summary>
public static class PhotoProposalLimits
{
    public const int MaxPendingPerContributor = 10;

    public const int MaxSendingsPerHour = 20;

    public static readonly TimeSpan SendingWindow = TimeSpan.FromHours(1);

    /// <summary>Why a contributor may not send another photo, if so: the pending limit is told first.</summary>
    public static Error? RefusalFor(ContributorPhotoActivity activity)
    {
        ArgumentNullException.ThrowIfNull(activity);
        if (activity.Pending >= MaxPendingPerContributor) return ContributionErrors.PendingPhotoProposalsLimitReached;
        if (activity.SentInWindow >= MaxSendingsPerHour) return ContributionErrors.PhotoSendingCeilingReached;
        return null;
    }
}

/// <summary>
/// What a contributor did with photos, read by the use case when they propose one (story 11, P10, P26): their photo proposals still
/// pending, and their sendings within the last <see cref="PhotoProposalLimits.SendingWindow"/>.
/// </summary>
public sealed record ContributorPhotoActivity(int Pending, int SentInWindow);
