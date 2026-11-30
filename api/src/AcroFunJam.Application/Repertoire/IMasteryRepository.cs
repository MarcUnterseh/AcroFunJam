using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire;

/// <summary>Port: stores the masteries (saved by <see cref="Common.IUnitOfWork"/>, story 15, ADR 0043).</summary>
public interface IMasteryRepository
{
    /// <summary>The mastery of this element by this practitioner; none when no role is declared.</summary>
    Task<Mastery?> Find(MasteryId id, CancellationToken ct);

    /// <summary>Adds or updates the mastery; deletes it when it has no role left (M3), never storing a mastery without role.</summary>
    void Save(Mastery mastery);
}
