namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// Who opens the address of a proposed photo (story 11, Q318): their account, and whether they may decide on proposals (validator or
/// administrator), read from their current role. A visitor is no viewer.
/// </summary>
public sealed record PhotoViewer(ContributorId Account, bool CanDecide);
