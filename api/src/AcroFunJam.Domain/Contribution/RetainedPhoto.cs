using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// The photo published when a photo proposal is accepted (story 11, P13, P14): the proposed texts, with the adjustments of the
/// validator if any. The proposal keeps both.
/// </summary>
public sealed record RetainedPhoto(AltText? AltText, PhotoCredit Credit)
{
    /// <summary>The proposed photo retained as is.</summary>
    public static RetainedPhoto As(ProposedPhoto proposed)
    {
        ArgumentNullException.ThrowIfNull(proposed);
        return new RetainedPhoto(proposed.AltText, proposed.Credit);
    }

    public bool IsAdjustedFrom(ProposedPhoto proposed) => AdjustmentsFrom(proposed).Count > 0;

    /// <summary>
    /// The texts whose retained value differs from the proposed one, in the order of the form (alternative text, then credit). Both
    /// values are normalised: a correction differing only by superfluous spaces is no adjustment.
    /// </summary>
    public IReadOnlyList<PhotoFieldAdjustment> AdjustmentsFrom(ProposedPhoto proposed)
    {
        ArgumentNullException.ThrowIfNull(proposed);
        var adjustments = new List<PhotoFieldAdjustment>();
        if (proposed.AltText != AltText) adjustments.Add(new AltTextAdjustment(proposed.AltText, AltText));
        if (proposed.Credit != Credit) adjustments.Add(new PhotoCreditAdjustment(proposed.Credit, Credit));
        return adjustments;
    }
}
