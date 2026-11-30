namespace AcroFunJam.Domain.SharedKernel;

/// <summary>
/// The account that ticked the confirmation of the rights, as Identity knows it (story 11, Q320, ADR 0042): a validator adding a photo
/// (Catalog) or a contributor proposing one (Contribution). Neutral, so that the confirmation belongs to the shared kernel.
/// </summary>
public readonly record struct ConfirmingAccountId(Guid Value);
