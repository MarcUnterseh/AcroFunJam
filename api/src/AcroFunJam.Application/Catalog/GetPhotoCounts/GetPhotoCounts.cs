using AcroFunJam.Domain.Catalog;

namespace AcroFunJam.Application.Catalog.GetPhotoCounts;

/// <summary>How many photos each of these poses has (story 11, Open Host Service of the Catalog): only the published photos count (Q316).</summary>
public sealed record GetPhotoCounts(IReadOnlyCollection<PoseId> Poses);
