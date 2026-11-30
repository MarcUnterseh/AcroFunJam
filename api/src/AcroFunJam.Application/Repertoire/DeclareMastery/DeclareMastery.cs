using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire.DeclareMastery;

/// <summary>A practitioner declares mastering a published pose or transition in a practice role (story 15, M1, M2).</summary>
public sealed record DeclareMastery(PractitionerId Practitioner, CatalogItem Item, PracticeRole Role);
