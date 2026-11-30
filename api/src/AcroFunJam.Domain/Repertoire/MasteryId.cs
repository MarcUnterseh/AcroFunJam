namespace AcroFunJam.Domain.Repertoire;

/// <summary>Identity of a mastery (ADR 0043): one per practitioner and element of the catalog.</summary>
public readonly record struct MasteryId(PractitionerId Practitioner, CatalogItem Item);
