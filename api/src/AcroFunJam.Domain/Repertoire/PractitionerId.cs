namespace AcroFunJam.Domain.Repertoire;

/// <summary>
/// Identifier of the practitioner who keeps a repertoire (story 15, Conformist to Identity): the value of the account identifier,
/// always read from the session (M13).
/// </summary>
public readonly record struct PractitionerId(Guid Value);
