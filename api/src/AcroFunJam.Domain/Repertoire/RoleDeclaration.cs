namespace AcroFunJam.Domain.Repertoire;

/// <summary>A practice role declared, and when (Q349: recorded, never presented, without history).</summary>
public sealed record RoleDeclaration(PracticeRole Role, DateTimeOffset DeclaredAt);
