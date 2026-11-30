using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution;

/// <summary>
/// Port: the log of the photos sent by each contributor (story 11, Q327, ADR 0042): one sending per proposal received, kept even when
/// the proposal is withdrawn, forgotten once past the window of <see cref="PhotoProposalLimits.SendingWindow"/>.
/// </summary>
public interface IPhotoSendingLog
{
    /// <summary>Records a sending, saved by <see cref="Common.IUnitOfWork"/>; the sendings past the window may be purged meanwhile.</summary>
    Task Record(ContributorId contributor, DateTimeOffset at, CancellationToken ct);

    /// <summary>How many photos this contributor sent strictly after this instant.</summary>
    Task<int> CountSince(ContributorId contributor, DateTimeOffset since, CancellationToken ct);
}
