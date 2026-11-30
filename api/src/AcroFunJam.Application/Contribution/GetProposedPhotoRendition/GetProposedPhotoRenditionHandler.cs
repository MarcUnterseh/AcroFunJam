using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.GetProposedPhotoRendition;

/// <summary>
/// The aggregate decides who sees the photo (Q318), from the current role of the viewer; whoever may not see it does not find it
/// (<c>contribution.proposal-not-found</c>), a visitor included.
/// </summary>
internal sealed class GetProposedPhotoRenditionHandler(IPosePhotoProposalRepository proposals, IValidators validators, IProposedPhotoStorage storage)
    : IQueryHandler<GetProposedPhotoRendition, Stream>
{
    public async Task<Result<Stream>> Handle(GetProposedPhotoRendition query, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(query);
        var proposal = await proposals.GetById(query.Proposal, ct);
        if (proposal is null) return ContributionErrors.ProposalNotFound;

        var viewer = query.Viewer is { } account
            ? new PhotoViewer(account, (await validators.Find(account.AsValidator(), ct))?.CanDecide == true)
            : null;
        if (!proposal.IsPhotoVisibleTo(viewer)) return ContributionErrors.ProposalNotFound;

        return await storage.Open(proposal.Id, query.Rendition, ct) is { } content
            ? Result<Stream>.Success(content)
            : ContributionErrors.ProposalNotFound;
    }
}
