using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire;

/// <summary>Read port: the masteries of one practitioner, and only theirs (story 15, M13).</summary>
public interface IMasteriesReader
{
    Task<IReadOnlyList<Mastery>> MasteriesOf(PractitionerId practitioner, CancellationToken ct);
}
