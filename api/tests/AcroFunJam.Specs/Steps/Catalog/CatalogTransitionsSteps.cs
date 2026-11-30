using System.Net.Http.Json;
using AcroFunJam.Specs.Support;
using AcroFunJam.Specs.Support.Catalog;
using Reqnroll;

namespace AcroFunJam.Specs.Steps.Catalog;

/// <summary>Story 15b, R11 (ADR 0044): the list of the transitions published in the catalog, read by anyone.</summary>
[Binding]
public sealed class CatalogTransitionsSteps(AcroFunJamApiFactory api)
{
    private TransitionListBody? _consulted;

    [When("un visiteur consulte la liste des transitions du catalogue")]
    public async Task WhenAVisitorConsultsTheTransitions()
    {
        using var client = api.CreateClient();
        var response = await client.GetAsync(new Uri("/catalog/transitions", UriKind.Relative));
        response.EnsureSuccessStatusCode();
        _consulted = await response.Content.ReadFromJsonAsync<TransitionListBody>();
    }

    [Then("la liste des transitions du catalogue est exactement :")]
    public async Task ThenTheTransitionsAreExactly(DataTable expected)
    {
        if (_consulted is null) await WhenAVisitorConsultsTheTransitions();
        _consulted.ShouldNotBeNull().Transitions
            .Select(t => new TransitionRow(t.FromPose.Name, t.ToPose.Name, t.Name ?? "", t.BaseDifficulty, t.FlyerDifficulty))
            .ShouldBe(expected.Rows.Select(row => new TransitionRow(
                row["pose de départ"], row["pose d'arrivée"], row["nom"],
                DifficultyLabels.ToCode(row["difficulté base"]), DifficultyLabels.ToCode(row["difficulté flyer"]))));
    }

    [Then("la liste des transitions du catalogue est vide")]
    public void ThenTheTransitionsAreEmpty() => _consulted.ShouldNotBeNull().Transitions.ShouldBeEmpty();

    private sealed record TransitionRow(string From, string To, string Name, string BaseDifficulty, string FlyerDifficulty);

    private sealed record TransitionListBody(IReadOnlyList<TransitionBody> Transitions);

    private sealed record TransitionBody(Guid Id, string? Name, PoseBody FromPose, PoseBody ToPose, string BaseDifficulty, string FlyerDifficulty);

    private sealed record PoseBody(Guid Id, string Name);
}
