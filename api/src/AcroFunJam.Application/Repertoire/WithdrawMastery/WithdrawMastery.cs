using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire.WithdrawMastery;

/// <summary>A practitioner withdraws a mastery for one practice role (story 15, M3), whether the element is still published or not.</summary>
public sealed record WithdrawMastery(PractitionerId Practitioner, CatalogItem Item, PracticeRole Role);
