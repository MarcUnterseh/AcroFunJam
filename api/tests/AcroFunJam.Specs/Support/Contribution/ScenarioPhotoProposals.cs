namespace AcroFunJam.Specs.Support.Contribution;

/// <summary>
/// The identifiers of the photo proposals received in the scenario (story 11), by contributor, pose and alternative text, so that a
/// step can designate « la proposition de la photo « Bird vue de face » de la pose "Bird" par Alice », or « la photo proposée « Bird
/// vue de face » » (an alternative text designates one photo in a scenario).
/// </summary>
public sealed class ScenarioPhotoProposals
{
    private readonly Dictionary<(string Contributor, string Pose, string? AltText), Guid> _ids = [];

    public void Received(string contributor, string pose, string? altText, Guid id) => _ids[(contributor, pose, altText)] = id;

    public Guid IdOf(string contributor, string pose, string? altText) =>
        _ids.TryGetValue((contributor, pose, altText), out var id)
            ? id
            : throw new InvalidOperationException($"Aucune proposition de la photo « {altText} » de la pose {pose} par {contributor} dans ce scénario.");

    public Guid IdOf(string altText) =>
        _ids.Where(entry => entry.Key.AltText == altText).Select(entry => (Guid?)entry.Value).LastOrDefault()
        ?? throw new InvalidOperationException($"Aucune proposition de la photo « {altText} » dans ce scénario.");

    /// <summary>The pending proposals of a contributor, oldest first, as received in the scenario (for the withdrawals of a set-up).</summary>
    public IReadOnlyList<Guid> Of(string contributor) => [.. _ids.Where(entry => entry.Key.Contributor == contributor).Select(entry => entry.Value)];

    public void Forget(Guid id)
    {
        foreach (var key in _ids.Where(entry => entry.Value == id).Select(entry => entry.Key).ToList()) _ids.Remove(key);
    }
}
