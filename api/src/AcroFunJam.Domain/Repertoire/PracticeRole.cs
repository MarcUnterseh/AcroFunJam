using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>
/// The role in which a practitioner masters an element (story 15, M1, M2): base or flyer. For a transition where the roles swap, the
/// role held at its start. Ordered: base, then flyer.
/// </summary>
public sealed record PracticeRole
{
    public static PracticeRole Base { get; } = new("base");

    public static PracticeRole Flyer { get; } = new("flyer");

    /// <summary>Every practice role, in the order of presentation (base, then flyer).</summary>
    public static IReadOnlyList<PracticeRole> All { get; } = [Base, Flyer];

    /// <summary>Stable code of the HTTP contract (ADR 0043).</summary>
    public string Code { get; }

    private PracticeRole(string code) => Code = code;

    public static Result<PracticeRole> FromCode(string? code) =>
        All.SingleOrDefault(role => role.Code == code) is { } role ? Result<PracticeRole>.Success(role) : RepertoireErrors.UnknownPracticeRole;

    public bool Equals(PracticeRole? other) => other is not null && Code == other.Code;

    public override int GetHashCode() => Code.GetHashCode(StringComparison.Ordinal);
}
