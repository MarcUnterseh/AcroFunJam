using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Contribution.GetMyProposals;

/// <summary>
/// « Mes propositions »: the pose proposals and revision proposals submitted by <paramref name="Requester"/>, the most recently
/// submitted first (story 6, ADR 0027).
/// </summary>
public sealed record GetMyProposals(ContributorId Requester);

/// <summary>
/// One of their photo proposals in « Mes propositions » (story 11, P19): as the domain presents it, with the addresses of its preview,
/// if any (the photo of the proposal while pending, the published photo once accepted).
/// </summary>
public sealed record MyPosePhotoProposalDto(MyPosePhotoProposal Proposal, PhotoSources? Preview) : IMyProposal
{
    public DateTimeOffset SubmittedAt => Proposal.SubmittedAt;

    public PoseName ListedName => Proposal.ListedName;

    public Guid Identifier => Proposal.Identifier;
}
