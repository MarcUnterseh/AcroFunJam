using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.CountMyPendingPhotoProposals;

/// <summary>How many photo proposals of the requester are pending, and the maximum (story 11, UX-61): known before proposing.</summary>
public sealed record CountMyPendingPhotoProposals(ContributorId Requester);

/// <summary>The photo proposals of a contributor pending validation, out of <see cref="Max"/> at most.</summary>
public sealed record PendingPhotoProposalsCount(int Count, int Max);
