using AcroFunJam.Domain.Catalog;

namespace AcroFunJam.Application.Catalog.GetPhotosFromProposals;

/// <summary>
/// The photos published from these proposals that are still on their pose, with the addresses of their sizes (story 11, P19): the
/// preview of an accepted photo in « Mes propositions », or « acceptée puis retirée de la pose » when it is left out.
/// </summary>
public sealed record GetPhotosFromProposals(IReadOnlyCollection<SourceProposalId> Sources);
