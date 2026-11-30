using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>
/// A practitioner has withdrawn a declared mastery for one practice role (M3). Named « …Recorded », as
/// PosePhotoProposalWithdrawalRecorded, since domain events end in « -ed » (TacticalPatternTests).
/// </summary>
public sealed record MasteryWithdrawalRecorded(PractitionerId Practitioner, CatalogItem Item, PracticeRole Role, DateTimeOffset OccurredAt) : IDomainEvent;
