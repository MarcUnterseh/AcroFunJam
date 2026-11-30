using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>
/// What a practitioner declares to master of one element of the catalog (story 15, ADR 0043), an aggregate of its own: no rule binds
/// several elements (Q342, Q353). Its practice roles are declared and withdrawn independently (M1, M3); declaring again, or withdrawing
/// what is absent, changes nothing and raises nothing, the first declaration keeping its date (M4, Q343, Q349). A mastery left without
/// any role leaves the repertoire (M3): it is never stored.
/// </summary>
public sealed class Mastery : AggregateRoot<MasteryId>
{
    private readonly Dictionary<PracticeRole, DateTimeOffset> _declarations;

    private Mastery(MasteryId id, IEnumerable<RoleDeclaration> declarations) : base(id) =>
        _declarations = declarations.ToDictionary(d => d.Role, d => d.DeclaredAt);

    /// <summary>The mastery of an element not declared yet by this practitioner: no role.</summary>
    public static Mastery NotYetDeclared(PractitionerId practitioner, CatalogItem item) => new(new MasteryId(practitioner, item), []);

    /// <summary>Restores a mastery loaded from storage, without raising any event.</summary>
    public static Mastery Rehydrate(MasteryId id, IEnumerable<RoleDeclaration> declarations) => new(id, declarations);

    /// <summary>The declared practice roles, base then flyer.</summary>
    public IReadOnlyList<PracticeRole> Roles => [.. PracticeRole.All.Where(_declarations.ContainsKey)];

    /// <summary>No role is declared any more: the element is not in the repertoire.</summary>
    public bool HasNoRole => _declarations.Count == 0;

    public bool Covers(PracticeRole role) => _declarations.ContainsKey(role);

    /// <summary>When the role was declared, if it is.</summary>
    public DateTimeOffset? DeclaredAt(PracticeRole role) => _declarations.TryGetValue(role, out var at) ? at : null;

    public void Declare(PracticeRole role, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(role);
        if (!_declarations.TryAdd(role, now)) return;
        Raise(new MasteryDeclared(Id.Practitioner, Id.Item, role, now));
    }

    public void Withdraw(PracticeRole role, DateTimeOffset now)
    {
        ArgumentNullException.ThrowIfNull(role);
        if (!_declarations.Remove(role)) return;
        Raise(new MasteryWithdrawalRecorded(Id.Practitioner, Id.Item, role, now));
    }
}
