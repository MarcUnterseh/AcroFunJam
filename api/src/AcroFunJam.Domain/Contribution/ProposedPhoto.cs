using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// The texts of a proposed photo (story 11, P6): its alternative text, optional, and its credit, with the content rules of a photo
/// (story 10). Never the file: the proposal keeps its dimensions, and its sizes are stored apart (ADR 0042).
/// </summary>
public sealed record ProposedPhoto
{
    public AltText? AltText { get; }

    public PhotoCredit Credit { get; }

    private ProposedPhoto(AltText? altText, PhotoCredit credit)
    {
        AltText = altText;
        Credit = credit;
    }

    /// <summary>The texts as typed, normalised: the alternative text first, then the credit, in the order of the form.</summary>
    public static Result<ProposedPhoto> Create(string? altText, string? credit)
    {
        var alt = SharedKernel.AltText.Create(altText);
        if (alt.IsFailure) return alt.Error!;
        var photoCredit = PhotoCredit.Create(credit);
        if (photoCredit.IsFailure) return photoCredit.Error!;
        return Result<ProposedPhoto>.Success(new ProposedPhoto(alt.Value, photoCredit.Value!));
    }

    /// <summary>The photo retained with the adjustments of a validator: the adjusted texts replace the proposed ones (P14).</summary>
    public RetainedPhoto Retain(PhotoAdjustments adjustments)
    {
        ArgumentNullException.ThrowIfNull(adjustments);
        return new RetainedPhoto(adjustments.AdjustsAltText ? adjustments.AltText : AltText, adjustments.Credit ?? Credit);
    }
}
