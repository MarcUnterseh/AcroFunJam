using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// A text of a photo the validator adjusted, with the proposed and the retained value (story 11, P14): a closed hierarchy, in the
/// order of the form.
/// </summary>
public abstract record PhotoFieldAdjustment;

/// <summary>The alternative text, given, corrected or removed (none: no alternative text).</summary>
public sealed record AltTextAdjustment(AltText? Proposed, AltText? Retained) : PhotoFieldAdjustment;

public sealed record PhotoCreditAdjustment(PhotoCredit Proposed, PhotoCredit Retained) : PhotoFieldAdjustment;
