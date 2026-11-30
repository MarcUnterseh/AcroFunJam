namespace AcroFunJam.Infrastructure.Persistence.Repertoire;

/// <summary>A row of repertoire.masteries (ADR 0043): one per practitioner and element, a date per declared practice role.</summary>
public sealed class MasteryRecord
{
    public Guid PractitionerId { get; set; }

    /// <summary><c>pose</c> or <c>transition</c>.</summary>
    public required string ItemKind { get; set; }

    public Guid ItemId { get; set; }

    public DateTimeOffset? BaseDeclaredAt { get; set; }

    public DateTimeOffset? FlyerDeclaredAt { get; set; }
}
