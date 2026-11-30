using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Catalog;

/// <summary>
/// A photo of a pose (story 10): its alternative text and credit, its dimensions once turned upright, the confirmation of the
/// rights, and its rank of addition, which orders the photos after the main one.
/// </summary>
public sealed class Photo : Entity<PhotoId>
{
    /// <summary>None when the photo was added or corrected without one (revision of 2026-11-26).</summary>
    public AltText? AltText { get; private set; }
    public PhotoCredit Credit { get; private set; }
    public PhotoDimensions Dimensions { get; }
    public RightsConfirmation Rights { get; }
    public int AdditionRank { get; }
    public DateTimeOffset AddedAt { get; }

    /// <summary>The proposal the photo was published from (story 11, ADR 0042); none for a photo added directly.</summary>
    public SourceProposalId? Source { get; }

    private Photo(
        PhotoId id, AltText? altText, PhotoCredit credit, PhotoDimensions dimensions, RightsConfirmation rights, int additionRank,
        DateTimeOffset addedAt, SourceProposalId? source) : base(id)
    {
        Source = source;
        AltText = altText;
        Credit = credit;
        Dimensions = dimensions;
        Rights = rights;
        AdditionRank = additionRank;
        AddedAt = addedAt;
    }

    internal static Photo New(
        PhotoId id, PhotoDimensions dimensions, AltText? altText, PhotoCredit credit, RightsConfirmation rights, int rank, DateTimeOffset now,
        SourceProposalId? source) =>
        new(id, altText, credit, dimensions, rights, rank, now, source);

    /// <summary>Restores a photo loaded from storage.</summary>
    public static Photo Rehydrate(
        PhotoId id, AltText? altText, PhotoCredit credit, PhotoDimensions dimensions, RightsConfirmation rights, int additionRank,
        DateTimeOffset addedAt, SourceProposalId? source = null) => new(id, altText, credit, dimensions, rights, additionRank, addedAt, source);

    /// <returns>Whether anything changed.</returns>
    internal bool Correct(AltText? altText, PhotoCredit credit)
    {
        if (AltText == altText && Credit == credit) return false;
        AltText = altText;
        Credit = credit;
        return true;
    }
}
