using AcroFunJam.Application.Repertoire;
using AcroFunJam.Domain.Repertoire;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Persistence.Repertoire;

/// <summary>
/// EF Core adapter of <see cref="IMasteryRepository"/> and <see cref="IMasteriesReader"/> (ADR 0043): one row per mastery. A save inserts
/// a mastery read nowhere, updates the dates of a stored one, and deletes it once it has no role (M3); the lock <c>mastery</c>
/// serialises the writers of a mastery.
/// </summary>
public sealed class EfMasteryRepository(AcroFunJamDbContext context, TrackedAggregates aggregates) : IMasteryRepository, IMasteriesReader
{
    private const string Pose = "pose";
    private const string Transition = "transition";

    private readonly HashSet<MasteryId> _stored = [];

    public async Task<Mastery?> Find(MasteryId id, CancellationToken ct)
    {
        var kind = KindCode(id.Item.Kind);
        var record = await context.Set<MasteryRecord>().AsNoTracking()
            .SingleOrDefaultAsync(m => m.PractitionerId == id.Practitioner.Value && m.ItemKind == kind && m.ItemId == id.Item.Id, ct);
        if (record is null) return null;

        _stored.Add(id);
        var mastery = ToMastery(record);
        aggregates.Track(mastery);
        return mastery;
    }

    public async Task<IReadOnlyList<Mastery>> MasteriesOf(PractitionerId practitioner, CancellationToken ct)
    {
        var records = await context.Set<MasteryRecord>().AsNoTracking().Where(m => m.PractitionerId == practitioner.Value).ToListAsync(ct);
        return [.. records.Select(ToMastery)];
    }

    public void Save(Mastery mastery)
    {
        ArgumentNullException.ThrowIfNull(mastery);
        aggregates.Track(mastery);
        var record = ToRecord(mastery);
        if (mastery.HasNoRole)
        {
            if (_stored.Remove(mastery.Id)) context.Set<MasteryRecord>().Remove(record);
            return;
        }

        if (_stored.Add(mastery.Id))
        {
            context.Set<MasteryRecord>().Add(record);
            return;
        }

        var entry = context.Set<MasteryRecord>().Attach(record);
        entry.Property(m => m.BaseDeclaredAt).IsModified = true;
        entry.Property(m => m.FlyerDeclaredAt).IsModified = true;
    }

    private static MasteryRecord ToRecord(Mastery mastery) => new()
    {
        PractitionerId = mastery.Id.Practitioner.Value,
        ItemKind = KindCode(mastery.Id.Item.Kind),
        ItemId = mastery.Id.Item.Id,
        BaseDeclaredAt = mastery.DeclaredAt(PracticeRole.Base),
        FlyerDeclaredAt = mastery.DeclaredAt(PracticeRole.Flyer),
    };

    private static Mastery ToMastery(MasteryRecord record)
    {
        var item = record.ItemKind switch
        {
            Pose => CatalogItem.Pose(record.ItemId),
            Transition => CatalogItem.Transition(record.ItemId),
            // Stored data always met the rules when written: breaking them now is a bug.
            _ => throw new InvalidOperationException($"Invalid stored kind « {record.ItemKind} » of a mastery."),
        };
        List<RoleDeclaration> declarations = [];
        if (record.BaseDeclaredAt is { } baseAt) declarations.Add(new RoleDeclaration(PracticeRole.Base, baseAt));
        if (record.FlyerDeclaredAt is { } flyerAt) declarations.Add(new RoleDeclaration(PracticeRole.Flyer, flyerAt));
        return Mastery.Rehydrate(new MasteryId(new PractitionerId(record.PractitionerId), item), declarations);
    }

    private static string KindCode(CatalogItemKind kind) => kind == CatalogItemKind.Pose ? Pose : Transition;
}
