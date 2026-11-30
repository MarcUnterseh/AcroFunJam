using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Contribution;

/// <summary>
/// Fake of <see cref="IPhotoProposalReservation"/> (story 11): records the reservations and whether one is held, so that a fake port
/// can tell whether it is called inside.
/// </summary>
internal sealed class FakePhotoProposalReservation : IPhotoProposalReservation
{
    public List<(ContributorId? Contributor, PublishedPoseId Pose)> Reserved { get; } = [];

    public bool IsHeld { get; private set; }

    public Task<Result<T>> Run<T>(ContributorId contributor, PublishedPoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct) =>
        Held((contributor, pose), work, ct);

    public Task<Result<T>> RunForPose<T>(PublishedPoseId pose, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct) =>
        Held((null, pose), work, ct);

    private async Task<Result<T>> Held<T>((ContributorId?, PublishedPoseId) reservation, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(work);
        Reserved.Add(reservation);
        IsHeld = true;
        try
        {
            return await work(ct);
        }
        finally
        {
            IsHeld = false;
        }
    }
}

/// <summary>In-memory fake of <see cref="IPosePhotoProposalRepository"/> and <see cref="IPosePhotoProposalsReader"/>.</summary>
internal sealed class FakePosePhotoProposalRepository(params PosePhotoProposal[] stored) : IPosePhotoProposalRepository, IPosePhotoProposalsReader
{
    public List<PosePhotoProposal> Stored { get; } = [.. stored];

    public List<PosePhotoProposal> Added { get; } = [];

    public List<PosePhotoProposal> Updated { get; } = [];

    public List<PosePhotoProposal> Removed { get; } = [];

    /// <summary>Pending proposals of a contributor counted besides the stored ones (e.g. 10 already pending).</summary>
    public int MorePending { get; set; }

    public FakePhotoProposalReservation? Reservation { get; init; }

    public List<bool> AddsInReservation { get; } = [];

    public void Add(PosePhotoProposal proposal)
    {
        AddsInReservation.Add(Reservation?.IsHeld == true);
        Added.Add(proposal);
    }

    public void Update(PosePhotoProposal proposal) => Updated.Add(proposal);

    public void Remove(PosePhotoProposal proposal) => Removed.Add(proposal);

    public Task<PosePhotoProposal?> GetById(PosePhotoProposalId id, CancellationToken ct) =>
        Task.FromResult(Stored.Concat(Added).Except(Removed).SingleOrDefault(p => p.Id == id));

    public Task<int> CountPendingOf(ContributorId contributor, CancellationToken ct) =>
        Task.FromResult(MorePending + All().Count(p => p.Contributor == contributor && p.Status == ProposalStatus.Pending));

    public Task<IReadOnlyList<PosePhotoProposal>> ListPending(CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<PosePhotoProposal>>([.. All().Where(p => p.Status == ProposalStatus.Pending)]);

    public Task<int> CountPending(CancellationToken ct) => Task.FromResult(All().Count(p => p.Status == ProposalStatus.Pending));

    public Task<IReadOnlyList<PosePhotoProposal>> ListSubmittedBy(ContributorId contributor, CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<PosePhotoProposal>>([.. All().Where(p => p.Contributor == contributor)]);

    private IEnumerable<PosePhotoProposal> All() => Stored.Concat(Added).Except(Removed);
}

/// <summary>In-memory fake of <see cref="IPhotoSendingLog"/>: the sendings of each contributor.</summary>
internal sealed class FakePhotoSendingLog : IPhotoSendingLog
{
    public List<(ContributorId Contributor, DateTimeOffset At)> Sendings { get; } = [];

    public Task Record(ContributorId contributor, DateTimeOffset at, CancellationToken ct)
    {
        Sendings.Add((contributor, at));
        return Task.CompletedTask;
    }

    public Task<int> CountSince(ContributorId contributor, DateTimeOffset since, CancellationToken ct) =>
        Task.FromResult(Sendings.Count(s => s.Contributor == contributor && s.At > since));
}

/// <summary>In-memory fake of <see cref="IProposedPhotoStorage"/>.</summary>
internal sealed class FakeProposedPhotoStorage : IProposedPhotoStorage
{
    public Dictionary<PosePhotoProposalId, PhotoRenditions> Files { get; } = [];

    public List<PosePhotoProposalId> Deleted { get; } = [];

    public FakePhotoProposalReservation? Reservation { get; init; }

    public List<bool> StoresInReservation { get; } = [];

    public List<bool> DeletesInReservation { get; } = [];

    public Task Store(PosePhotoProposalId proposal, PhotoRenditions renditions, CancellationToken ct)
    {
        StoresInReservation.Add(Reservation?.IsHeld == true);
        Files[proposal] = renditions;
        return Task.CompletedTask;
    }

    public Task<PhotoRenditions?> Read(PosePhotoProposalId proposal, CancellationToken ct) => Task.FromResult(Files.GetValueOrDefault(proposal));

    public Task<Stream?> Open(PosePhotoProposalId proposal, PhotoRendition rendition, CancellationToken ct) =>
        Task.FromResult<Stream?>(Files.TryGetValue(proposal, out var renditions) ? new MemoryStream(renditions.Of(rendition).Content.ToArray()) : null);

    public Task Delete(PosePhotoProposalId proposal, CancellationToken ct)
    {
        DeletesInReservation.Add(Reservation?.IsHeld == true);
        Files.Remove(proposal);
        Deleted.Add(proposal);
        return Task.CompletedTask;
    }
}

/// <summary>In-memory fake of <see cref="ICatalogPhotos"/>: the number of photos of each pose, the photos published from proposals.</summary>
internal sealed class FakeCatalogPhotos : ICatalogPhotos
{
    public Dictionary<PublishedPoseId, int> Counts { get; } = [];

    public Dictionary<PosePhotoProposalId, PhotoSources> Published { get; } = [];

    public Task<Result<IReadOnlyDictionary<PublishedPoseId, int>>> CountsOf(IReadOnlyCollection<PublishedPoseId> poses, CancellationToken ct) =>
        Task.FromResult(Result<IReadOnlyDictionary<PublishedPoseId, int>>.Success(poses.Distinct().ToDictionary(p => p, p => Counts.GetValueOrDefault(p))));

    public Task<Result<IReadOnlyDictionary<PosePhotoProposalId, PhotoSources>>> PublishedFrom(
        IReadOnlyCollection<PosePhotoProposalId> proposals, CancellationToken ct) =>
        Task.FromResult(Result<IReadOnlyDictionary<PosePhotoProposalId, PhotoSources>>.Success(
            Published.Where(p => proposals.Contains(p.Key)).ToDictionary(p => p.Key, p => p.Value)));
}

/// <summary>Fake of <see cref="IProposedPhotoAddresses"/>: the paths of the API (ADR 0042).</summary>
internal sealed class FakeProposedPhotoAddresses : IProposedPhotoAddresses
{
    public PhotoSources Of(PosePhotoProposalId proposal) => new(
        $"/contribution/pose-photo-proposals/{proposal.Value}/photo/thumbnail", $"/contribution/pose-photo-proposals/{proposal.Value}/photo/page",
        $"/contribution/pose-photo-proposals/{proposal.Value}/photo/enlarged");
}

/// <summary>A pose of the catalog as Contribution reads it, by its name.</summary>
internal static class APublishedPoseNamed
{
    public static PublishedPose Of(string name) => new(
        new PublishedPoseId(Guid.NewGuid()),
        new PriorPose(
            PoseName.Create(name).Value!,
            Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Intermediate).Value!,
            FlowBoundaries.Create(canStartFlow: true, canEndFlow: true).Value!),
        new PublishedPoseVersion(1));
}
