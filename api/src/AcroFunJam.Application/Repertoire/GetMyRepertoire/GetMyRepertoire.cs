using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Repertoire.GetMyRepertoire;

/// <summary>A practitioner consults their own repertoire (story 15, M12, M13): the practitioner always comes from the session.</summary>
public sealed record GetMyRepertoire(PractitionerId Practitioner);
