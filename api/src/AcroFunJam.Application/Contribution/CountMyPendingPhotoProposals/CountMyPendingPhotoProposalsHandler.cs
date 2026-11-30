using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.CountMyPendingPhotoProposals;

internal sealed class CountMyPendingPhotoProposalsHandler(IPosePhotoProposalRepository proposals)
    : IQueryHandler<CountMyPendingPhotoProposals, PendingPhotoProposalsCount>
{
    public async Task<Result<PendingPhotoProposalsCount>> Handle(CountMyPendingPhotoProposals query, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(query);
        return Result<PendingPhotoProposalsCount>.Success(
            new PendingPhotoProposalsCount(await proposals.CountPendingOf(query.Requester, ct), PhotoProposalLimits.MaxPendingPerContributor));
    }
}
