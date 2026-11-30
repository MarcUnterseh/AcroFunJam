using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>A practitioner has declared mastering an element in a practice role not declared yet (M1, M2).</summary>
public sealed record MasteryDeclared(PractitionerId Practitioner, CatalogItem Item, PracticeRole Role, DateTimeOffset OccurredAt) : IDomainEvent;
