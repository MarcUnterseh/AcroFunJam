using AcroFunJam.Application.Contribution;
using AcroFunJam.Domain.Contribution;
using Microsoft.EntityFrameworkCore;

namespace AcroFunJam.Infrastructure.Persistence.Contribution;

/// <summary>EF Core adapter of <see cref="IPosePhotoProposalRepository"/> and <see cref="IPosePhotoProposalsReader"/> (ADR 0042).</summary>
public sealed class EfPosePhotoProposalRepository(AcroFunJamDbContext context, TrackedAggregates aggregates)
    : IPosePhotoProposalRepository, IPosePhotoProposalsReader
{
    public void Add(PosePhotoProposal proposal)
    {
        ArgumentNullException.ThrowIfNull(proposal);
        context.Set<PosePhotoProposalRecord>().Add(PosePhotoProposalRecords.ToRecord(proposal));
        aggregates.Track(proposal);
    }

    /// <summary>UPDATE … WHERE id = @id AND status = 'pending': the status is the concurrency token of the record (ADR 0022).</summary>
    public void Update(PosePhotoProposal proposal)
    {
        ArgumentNullException.ThrowIfNull(proposal);
        var entry = context.Set<PosePhotoProposalRecord>().Attach(PosePhotoProposalRecords.ToRecord(proposal));
        entry.Property(p => p.Status).OriginalValue = PosePhotoProposalRecords.PendingStatus;
        entry.Property(p => p.Status).IsModified = true;
        entry.Property(p => p.DecidedBy).IsModified = true;
        entry.Property(p => p.DecidedAt).IsModified = true;
        entry.Property(p => p.RejectionReason).IsModified = true;
        entry.Property(p => p.RetainedAltText).IsModified = true;
        entry.Property(p => p.RetainedCredit).IsModified = true;
        entry.Property(p => p.AdjustmentNote).IsModified = true;
        aggregates.Track(proposal);
    }

    /// <summary>DELETE … WHERE id = @id AND status = 'pending': a proposal decided meanwhile is not withdrawn (Q321).</summary>
    public void Remove(PosePhotoProposal proposal)
    {
        ArgumentNullException.ThrowIfNull(proposal);
        var entry = context.Set<PosePhotoProposalRecord>().Attach(PosePhotoProposalRecords.ToRecord(proposal));
        entry.Property(p => p.Status).OriginalValue = PosePhotoProposalRecords.PendingStatus;
        entry.State = EntityState.Deleted;
        aggregates.Track(proposal);
    }

    public async Task<PosePhotoProposal?> GetById(PosePhotoProposalId id, CancellationToken ct)
    {
        var record = await context.Set<PosePhotoProposalRecord>().AsNoTracking().SingleOrDefaultAsync(p => p.Id == id.Value, ct);
        return record is null ? null : PosePhotoProposalRecords.ToProposal(record);
    }

    public Task<int> CountPendingOf(ContributorId contributor, CancellationToken ct) =>
        Pending().CountAsync(p => p.ContributorId == contributor.Value, ct);

    public async Task<IReadOnlyList<PosePhotoProposal>> ListPending(CancellationToken ct) =>
        [.. (await Pending().AsNoTracking().ToListAsync(ct)).Select(PosePhotoProposalRecords.ToProposal)];

    public Task<int> CountPending(CancellationToken ct) => Pending().CountAsync(ct);

    public async Task<IReadOnlyList<PosePhotoProposal>> ListSubmittedBy(ContributorId contributor, CancellationToken ct) =>
        [.. (await context.Set<PosePhotoProposalRecord>().AsNoTracking().Where(p => p.ContributorId == contributor.Value).ToListAsync(ct))
            .Select(PosePhotoProposalRecords.ToProposal)];

    private IQueryable<PosePhotoProposalRecord> Pending() =>
        context.Set<PosePhotoProposalRecord>().Where(p => p.Status == PosePhotoProposalRecords.PendingStatus);
}

/// <summary>EF Core adapter of <see cref="IPhotoSendingLog"/> (Q327, ADR 0042).</summary>
public sealed class EfPhotoSendingLog(AcroFunJamDbContext context) : IPhotoSendingLog
{
    /// <summary>Adds the sending (saved with the proposal), after purging the sendings past the window, which no longer count.</summary>
    public async Task Record(ContributorId contributor, DateTimeOffset at, CancellationToken ct)
    {
        var forgotten = at - PhotoProposalLimits.SendingWindow;
        await context.Set<PhotoSendingRecord>().Where(s => s.SentAt < forgotten).ExecuteDeleteAsync(ct);
        context.Set<PhotoSendingRecord>().Add(new PhotoSendingRecord { ContributorId = contributor.Value, SentAt = at });
    }

    public Task<int> CountSince(ContributorId contributor, DateTimeOffset since, CancellationToken ct) =>
        context.Set<PhotoSendingRecord>().CountAsync(s => s.ContributorId == contributor.Value && s.SentAt > since, ct);
}
