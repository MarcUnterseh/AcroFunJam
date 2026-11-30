using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// The corrections of a validator before accepting a photo (story 11, P14, Q323): the alternative text (unchanged, replaced or
/// removed) and the credit (unchanged or replaced), with the content rules of a photo; never the file.
/// </summary>
public sealed record PhotoAdjustments
{
    /// <summary>Nothing adjusted: the proposed photo is retained as is.</summary>
    public static PhotoAdjustments None { get; } = new(adjustsAltText: false, altText: null, credit: null);

    /// <summary>Whether the alternative text is adjusted; then <see cref="AltText"/> is the retained one (none: removed).</summary>
    public bool AdjustsAltText { get; }

    public AltText? AltText { get; }

    /// <summary>The retained credit; none keeps the proposed one.</summary>
    public PhotoCredit? Credit { get; }

    private PhotoAdjustments(bool adjustsAltText, AltText? altText, PhotoCredit? credit)
    {
        AdjustsAltText = adjustsAltText;
        AltText = altText;
        Credit = credit;
    }

    /// <param name="altText">None keeps the proposed one; empty or blank removes it.</param>
    /// <param name="credit">None keeps the proposed one; a credit is never removed.</param>
    public static Result<PhotoAdjustments> Create(string? altText, string? credit)
    {
        AltText? alt = null;
        if (altText is not null)
        {
            var created = SharedKernel.AltText.Create(altText);
            if (created.IsFailure) return created.Error!;
            alt = created.Value;
        }

        PhotoCredit? retainedCredit = null;
        if (credit is not null)
        {
            var created = PhotoCredit.Create(credit);
            if (created.IsFailure) return created.Error!;
            retainedCredit = created.Value;
        }

        return Result<PhotoAdjustments>.Success(new PhotoAdjustments(altText is not null, alt, retainedCredit));
    }
}
