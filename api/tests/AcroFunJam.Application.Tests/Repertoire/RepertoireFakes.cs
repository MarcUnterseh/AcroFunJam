using AcroFunJam.Application.Repertoire;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Repertoire;

namespace AcroFunJam.Application.Tests.Repertoire;

/// <summary>Fake of <see cref="IMasteryRepository"/> and <see cref="IMasteriesReader"/>: the masteries, in memory.</summary>
internal sealed class FakeMasteries : IMasteryRepository, IMasteriesReader
{
    public Dictionary<MasteryId, Mastery> Stored { get; } = [];

    public List<Mastery> Saved { get; } = [];

    /// <summary>Whether each read happened inside the lock of the mastery.</summary>
    public List<bool> FindsInsideLock { get; } = [];

    public FakeMasteryLock? Lock { get; init; }

    public Task<Mastery?> Find(MasteryId id, CancellationToken ct)
    {
        FindsInsideLock.Add(Lock?.Held == id);
        return Task.FromResult(Stored.GetValueOrDefault(id));
    }

    public void Save(Mastery mastery)
    {
        Saved.Add(mastery);
        if (mastery.HasNoRole) Stored.Remove(mastery.Id);
        else Stored[mastery.Id] = mastery;
    }

    public Task<IReadOnlyList<Mastery>> MasteriesOf(PractitionerId practitioner, CancellationToken ct) =>
        Task.FromResult<IReadOnlyList<Mastery>>([.. Stored.Values.Where(m => m.Id.Practitioner == practitioner)]);
}

/// <summary>Fake of <see cref="IMasteryLock"/>: records the masteries locked, and which one is held during the work.</summary>
internal sealed class FakeMasteryLock : IMasteryLock
{
    public List<MasteryId> Locked { get; } = [];

    public MasteryId? Held { get; private set; }

    public async Task<Result<T>> Run<T>(MasteryId mastery, Func<CancellationToken, Task<Result<T>>> work, CancellationToken ct)
    {
        Locked.Add(mastery);
        Held = mastery;
        try
        {
            return await work(ct);
        }
        finally
        {
            Held = null;
        }
    }
}

/// <summary>Fake of <see cref="IPublishedCatalogItems"/>: what the Catalog publishes, or its failure; records the questions.</summary>
internal sealed class FakePublishedCatalogItems : IPublishedCatalogItems
{
    public List<PublishedPose> Poses { get; } = [];

    public List<PublishedTransition> Transitions { get; } = [];

    public Error? Failure { get; set; }

    public List<IReadOnlyCollection<CatalogItem>> Questions { get; } = [];

    public Task<Result<PublishedItems>> Describe(IReadOnlyCollection<CatalogItem> items, CancellationToken ct)
    {
        Questions.Add(items);
        if (Failure is not null) return Task.FromResult<Result<PublishedItems>>(Failure);
        return Task.FromResult(Result<PublishedItems>.Success(new PublishedItems(
            Poses.Where(p => items.Contains(CatalogItem.Pose(p.Id))),
            Transitions.Where(t => items.Contains(CatalogItem.Transition(t.Id))))));
    }
}

/// <summary>A clock the test moves forward (« le lendemain »).</summary>
internal sealed class MovableClock(DateTimeOffset now) : TimeProvider
{
    private DateTimeOffset _now = now;

    public void Advance(TimeSpan delay) => _now += delay;

    public override DateTimeOffset GetUtcNow() => _now;
}
