using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AcroFunJam.Application.Catalog.RevisePose;
using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Specs.Support;
using AcroFunJam.Specs.Support.Catalog;
using AcroFunJam.Specs.Support.Contribution;
using AcroFunJam.Specs.Support.Identity;
using Microsoft.Extensions.DependencyInjection;
using Reqnroll;

namespace AcroFunJam.Specs.Steps.Repertoire;

/// <summary>
/// Story 15 « Déclarer ce que je maîtrise » through the HTTP contract (ADR 0043): the steps find the poses in the catalog list and
/// the transitions on the page of their start pose, as the website does, then declare (PUT) or withdraw (DELETE) a practice role
/// and read GET /repertoire. A pose or a transition still pending validation has no catalog identifier: the identifier of its
/// proposal is sent, as unknown to the catalog.
/// </summary>
[Binding]
public sealed class RepertoireSteps(
    People people,
    Deployment deployment,
    CatalogPublishing catalog,
    ScenarioResponses responses,
    ScenarioProposals poseProposals,
    ScenarioTransitionProposals transitionProposals)
{
    /// <summary>« la pose "Bird" », « la transition sans nom de "Throne" vers "Bird" », « la transition "Ninja Star" de "Star" vers "Star" ».</summary>
    private const string Item = @"(la pose ""[^""]+""|la transition (?:sans nom|""[^""]+"") de ""[^""]+"" vers ""[^""]+"")";

    private const string Roles = "(en base|en flyer|en base et en flyer)";

    private const string Of = "(?:d'|de )";

    private HttpResponseMessage? _consultation;

    // --- States -------------------------------------------------------------------------------

    [Given(@"^la pose publiée ""([^""]+)"" dans le catalogue$")]
    public Task GivenAPublishedPose(string pose) => catalog.Publish(pose, "beginner", "beginner");

    [Given(@"^(\w+) maîtrise " + Item + " " + Roles + "$")]
    public async Task GivenSomeoneMasters(string name, string item, string roles)
    {
        foreach (var role in RoleCodes(roles))
        {
            var response = await Declare(await people.SignedInClient(name), item, role);
            response.StatusCode.ShouldBe(HttpStatusCode.NoContent, await response.Content.ReadAsStringAsync());
        }
    }

    [Given(@"^(\w+) a proposé la pose ""([^""]+)"", en attente de validation$")]
    public async Task GivenSomeoneProposedAPose(string name, string pose)
    {
        var client = await Contributor(name);
        var response = await client.PostAsJsonAsync(
            new Uri("/contribution/pose-proposals", UriKind.Relative),
            new { name = pose, baseDifficulty = "beginner", flyerDifficulty = "beginner", canStartFlow = true, canEndFlow = true });
        response.StatusCode.ShouldBe(HttpStatusCode.Created, await response.Content.ReadAsStringAsync());
        poseProposals.Received(name, pose, (await response.Content.ReadFromJsonAsync<Proposal>())!.Id);
    }

    [Given(@"^(\w+) a proposé la transition sans nom de ""([^""]+)"" vers ""([^""]+)"", en attente de validation$")]
    public async Task GivenSomeoneProposedAnUnnamedTransition(string name, string from, string to)
    {
        var client = await Contributor(name);
        var response = await client.PostAsJsonAsync(
            new Uri("/contribution/transition-proposals", UriKind.Relative),
            new { fromPoseId = await PoseId(from), toPoseId = await PoseId(to), baseDifficulty = "beginner", flyerDifficulty = "beginner" });
        response.StatusCode.ShouldBe(HttpStatusCode.Created, await response.Content.ReadAsStringAsync());
        transitionProposals.Received(name, from, to, null, (await response.Content.ReadFromJsonAsync<Proposal>())!.Id);
    }

    // --- Declaring and withdrawing ------------------------------------------------------------

    [When(@"^(\w+) déclare maîtriser " + Item + " " + Roles + "$")]
    public async Task WhenSomeoneDeclares(string name, string item, string roles)
    {
        foreach (var role in RoleCodes(roles)) responses.Last = await Declare(await people.SignedInClient(name), item, role);
    }

    [When(@"^un visiteur déclare maîtriser " + Item + " " + Roles + "$")]
    public async Task WhenAVisitorDeclares(string item, string roles)
    {
        using var visitor = deployment.Current.CreateClient();
        foreach (var role in RoleCodes(roles)) responses.Last = await Declare(visitor, item, role);
    }

    [When(@"^(\w+) retire sa maîtrise de " + Item + " " + Roles + "$")]
    public async Task WhenSomeoneWithdraws(string name, string item, string roles)
    {
        var client = await people.SignedInClient(name);
        foreach (var role in RoleCodes(roles))
        {
            responses.Last = await client.DeleteAsync(await Address(item, role));
            responses.Last.StatusCode.ShouldBe(HttpStatusCode.NoContent, await responses.Last.Content.ReadAsStringAsync());
        }
    }

    [Then(@"^la déclaration est impossible car (.+)$")]
    public async Task ThenTheDeclarationIsRefused(string reason)
    {
        var (status, code) = reason switch
        {
            "il faut être connecté" => (HttpStatusCode.Unauthorized, (string?)null),
            "le compte n'existe plus et il faut se reconnecter" => (HttpStatusCode.Unauthorized, "identity.account-deleted"),
            "la pose est introuvable" => (HttpStatusCode.NotFound, "repertoire.pose-not-found"),
            "la transition est introuvable" => (HttpStatusCode.NotFound, "repertoire.transition-not-found"),
            _ => throw new ArgumentOutOfRangeException(nameof(reason), reason, "Motif inconnu."),
        };
        await ShouldBeRefused(responses.Last.ShouldNotBeNull(), status, code);
    }

    // --- The catalog changes ------------------------------------------------------------------

    [When(@"^une modification de la pose ""([^""]+)"" qui la renomme ""([^""]+)"" est acceptée$")]
    public Task WhenARenamingIsAccepted(string pose, string newName) =>
        Revise(pose, current => current with { Name = newName });

    [When(@"^une modification de la pose ""([^""]+)"" qui passe sa difficulté flyer à « ([^»]+) » est acceptée$")]
    public Task WhenAFlyerDifficultyChangeIsAccepted(string pose, string difficulty) =>
        Revise(pose, current => current with { FlyerDifficulty = DifficultyLabels.ToCode(difficulty) });

    // --- Consulting ---------------------------------------------------------------------------

    [When(@"^(\w+) consulte son répertoire$")]
    public async Task WhenSomeoneConsultsTheirRepertoire(string name) =>
        _consultation = await (await people.SignedInClient(name)).GetAsync(RepertoireUri);

    [When("un visiteur consulte son répertoire")]
    public async Task WhenAVisitorConsultsTheirRepertoire()
    {
        using var visitor = deployment.Current.CreateClient();
        _consultation = await visitor.GetAsync(RepertoireUri);
    }

    [Then("la consultation est impossible car il faut être connecté")]
    public Task ThenTheConsultationIsRefused() => ShouldBeRefused(_consultation.ShouldNotBeNull(), HttpStatusCode.Unauthorized, null);

    [Then(@"^le répertoire " + Of + @"(\w+) contient exactement :$")]
    public async Task ThenTheRepertoireContainsExactly(string name, DataTable expected) =>
        (await Rows(name)).ShouldBe(Expected(expected), ignoreOrder: true);

    [Then(@"^le répertoire " + Of + @"(\w+) présente, dans cet ordre :$")]
    public async Task ThenTheRepertoirePresentsInOrder(string name, DataTable expected) =>
        (await Rows(name)).ShouldBe(Expected(expected));

    [Then(@"^le répertoire " + Of + @"(\w+) est vide$")]
    public async Task ThenTheRepertoireIsEmpty(string name) => (await Rows(name)).ShouldBeEmpty();

    // --- HTTP ---------------------------------------------------------------------------------

    private static readonly Uri RepertoireUri = new("/repertoire", UriKind.Relative);

    private static IEnumerable<string> RoleCodes(string roles) => roles switch
    {
        "en base" => ["base"],
        "en flyer" => ["flyer"],
        "en base et en flyer" => ["base", "flyer"],
        _ => throw new ArgumentOutOfRangeException(nameof(roles), roles, "Rôle de pratique inconnu."),
    };

    private async Task<HttpResponseMessage> Declare(HttpClient client, string item, string role) =>
        await client.PutAsync(await Address(item, role), content: null);

    private async Task<Uri> Address(string item, string role)
    {
        var quoted = item.Split('"');
        if (item.StartsWith("la pose ", StringComparison.Ordinal))
            return new Uri($"/repertoire/poses/{await PoseId(quoted[1])}/practice-roles/{role}", UriKind.Relative);

        // « la transition sans nom de "A" vers "B" » splits into 5 parts, « la transition "N" de "A" vers "B" » into 7.
        var (name, from, to) = quoted.Length == 5 ? ((string?)null, quoted[1], quoted[3]) : (quoted[1], quoted[3], quoted[5]);
        return new Uri($"/repertoire/transitions/{await TransitionId(from, to, name)}/practice-roles/{role}", UriKind.Relative);
    }

    private async Task<Guid> PoseId(string pose)
    {
        using var visitor = deployment.Current.CreateClient();
        var list = await visitor.GetFromJsonAsync<PoseList>(new Uri("/catalog/poses", UriKind.Relative));
        return list!.Poses.SingleOrDefault(p => p.Name == pose)?.Id
               ?? poseProposals.AnyIdOf(pose)
               ?? throw new InvalidOperationException($"La pose « {pose} » n'est ni publiée ni proposée dans ce scénario.");
    }

    private async Task<Guid> TransitionId(string from, string to, string? name)
    {
        using var visitor = deployment.Current.CreateClient();
        var page = await visitor.GetFromJsonAsync<PosePage>(new Uri($"/catalog/poses/{await PoseId(from)}", UriKind.Relative));
        return page!.TransitionsFrom.SingleOrDefault(t => t.OtherPose.Name == to && t.Name == name)?.Id
               ?? transitionProposals.AnyIdOf(from, to, name)
               ?? throw new InvalidOperationException($"La transition « {name ?? "sans nom"} » de {from} vers {to} n'est ni publiée ni proposée.");
    }

    /// <summary>A person of the scenario, registered as a user if the scenario did not introduce them (« Chloé a proposé… »).</summary>
    private async Task<HttpClient> Contributor(string name)
    {
        if (!people.IsKnown(name)) (await people.Register(name, People.DefaultEmail(name))).EnsureSuccessStatusCode();
        return await people.SignedInClient(name);
    }

    /// <summary>Revises the pose through the Catalog, as an accepted revision does (ADR 0024), from its current version.</summary>
    private async Task Revise(string pose, Func<PoseState, PoseState> change)
    {
        using var visitor = deployment.Current.CreateClient();
        var current = (await visitor.GetFromJsonAsync<PosePage>(new Uri($"/catalog/poses/{await PoseId(pose)}", UriKind.Relative)))!;
        var revised = change(new PoseState(current.Name, current.BaseDifficulty, current.FlyerDifficulty));

        using var scope = deployment.Current.Services.CreateScope();
        var handler = scope.ServiceProvider.GetRequiredService<ICommandHandler<RevisePose, PoseVersion>>();
        var result = await handler.Handle(
            new RevisePose(
                new Domain.Catalog.PoseId(current.Id),
                PoseName.Create(revised.Name).Value!,
                Difficulty.FromCodes(revised.BaseDifficulty, revised.FlyerDifficulty).Value!,
                FlowBoundaries.Create(current.CanStartFlow, current.CanEndFlow).Value!,
                PoseVersion.Of(current.Version),
                new SourceProposalId(Guid.NewGuid())),
            CancellationToken.None);
        if (result.IsFailure) throw new InvalidOperationException($"Cannot revise the pose {pose}: {result.Error}.");
    }

    private static async Task ShouldBeRefused(HttpResponseMessage response, HttpStatusCode status, string? code)
    {
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(status, body);
        if (code is not null) JsonSerializer.Deserialize<JsonElement>(body).GetProperty("title").GetString().ShouldBe(code);
    }

    // --- The repertoire as the tables present it ----------------------------------------------

    private async Task<IReadOnlyList<Row>> Rows(string name)
    {
        var response = await (await people.SignedInClient(name)).GetAsync(RepertoireUri);
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, body);
        var repertoire = JsonSerializer.Deserialize<RepertoireResponse>(body, JsonSerializerOptions.Web)!;
        return
        [
            .. repertoire.Poses.Select(p => new Row($"pose {p.Name}", p.PracticeRoles.Contains("base"), p.PracticeRoles.Contains("flyer"))),
            .. repertoire.Transitions.Select(t => new Row(
                t.Name is null ? $"transition {t.FromPose.Name} → {t.ToPose.Name}" : $"transition {t.Name} ({t.FromPose.Name} → {t.ToPose.Name})",
                t.PracticeRoles.Contains("base"), t.PracticeRoles.Contains("flyer"))),
        ];
    }

    private static IReadOnlyList<Row> Expected(DataTable table) =>
        [.. table.Rows.Select(row => new Row(row["élément"], row["en base"] == "oui", row["en flyer"] == "oui"))];

    private sealed record Row(string Item, bool Base, bool Flyer);

    private sealed record PoseState(string Name, string BaseDifficulty, string FlyerDifficulty);

    // Black-box view of the HTTP contract (deliberately not the Api types).
    private sealed record Proposal(Guid Id);

    private sealed record PoseList(IReadOnlyList<PoseListItem> Poses);

    private sealed record PoseListItem(Guid Id, string Name);

    private sealed record PosePage(
        Guid Id, string Name, string BaseDifficulty, string FlyerDifficulty, bool CanStartFlow, bool CanEndFlow, int Version,
        IReadOnlyList<LinkedTransition> TransitionsFrom);

    private sealed record LinkedTransition(Guid Id, NamedReference OtherPose, string? Name);

    private sealed record NamedReference(Guid Id, string Name);

    private sealed record RepertoireResponse(IReadOnlyList<MasteredPose> Poses, IReadOnlyList<MasteredTransition> Transitions);

    private sealed record MasteredPose(Guid Id, string Name, IReadOnlyList<string> PracticeRoles);

    private sealed record MasteredTransition(
        Guid Id, string? Name, NamedReference FromPose, NamedReference ToPose, IReadOnlyList<string> PracticeRoles);
}
