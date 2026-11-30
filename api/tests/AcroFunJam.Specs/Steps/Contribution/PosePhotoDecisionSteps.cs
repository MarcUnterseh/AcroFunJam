using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using AcroFunJam.Specs.Support;
using AcroFunJam.Specs.Support.Contribution;
using AcroFunJam.Specs.Support.Identity;
using Reqnroll;

namespace AcroFunJam.Specs.Steps.Contribution;

/// <summary>
/// Story 11: a photo proposal in the validation queue and the decisions on it (ADR 0042): POST …/{id}/acceptance with the adjusted
/// alternative text and credit (absent: unchanged; "": the alternative text removed) and an optional message, POST …/{id}/rejection.
/// A decision is observed in the database: who decided is never exposed to the contributor (ADR 0023).
/// </summary>
[Binding]
public sealed partial class PosePhotoDecisionSteps(
    People people, ScenarioPhotoProposals proposals, ScenarioDecisions decisions, ScenarioClock clock, Consultation consultation)
{
    private const string Proposal = @"la proposition de la photo « ([^»]+) » de la pose ""([^""]+)"" par (\w+)";
    private const string Text = @"« ?(.*?) ?»";
    private const string Day = @"(\d{4}-\d{2}-\d{2})";

    // --- Deciding -----------------------------------------------------------------------------

    [When("^(\\w+) accepte " + Proposal + "$")]
    public Task WhenSomeoneAccepts(string name, string altText, string pose, string contributor) =>
        Accept(name, proposals.IdOf(contributor, pose, altText), new AcceptanceRequest());

    [Given("^(\\w+) a accepté " + Proposal + "$")]
    public async Task GivenSomeoneHasAccepted(string name, string altText, string pose, string contributor)
    {
        await WhenSomeoneAccepts(name, altText, pose, contributor);
        await ShouldBeDecided();
    }

    [Given("^(\\w+) a tenté d'accepter " + Proposal + "$")]
    public Task GivenSomeoneHasTriedToAccept(string name, string altText, string pose, string contributor) =>
        WhenSomeoneAccepts(name, altText, pose, contributor);

    [When("^(\\w+) accepte le " + Day + " " + Proposal + "$")]
    public Task WhenSomeoneAcceptsOn(string name, string day, string altText, string pose, string contributor)
    {
        clock.SetUtcNow(ScenarioClock.Parse(day));
        return WhenSomeoneAccepts(name, altText, pose, contributor);
    }

    [When("^(\\w+) accepte " + Proposal + " en (corrigeant .+|retirant le texte alternatif)$")]
    public Task WhenSomeoneAcceptsWithAdjustments(string name, string altText, string pose, string contributor, string adjustments) =>
        Accept(name, proposals.IdOf(contributor, pose, altText), Adjusting(adjustments));

    [Given("^(\\w+) a accepté " + Proposal + " en (corrigeant .+|retirant le texte alternatif)$")]
    public async Task GivenSomeoneHasAcceptedWithAdjustments(string name, string altText, string pose, string contributor, string adjustments)
    {
        await WhenSomeoneAcceptsWithAdjustments(name, altText, pose, contributor, adjustments);
        await ShouldBeDecided();
    }

    [When("^(\\w+) refuse " + Proposal + " avec le motif " + Text + "$")]
    public Task WhenSomeoneRejects(string name, string altText, string pose, string contributor, string reason) =>
        Reject(name, proposals.IdOf(contributor, pose, altText), reason);

    [When("^(\\w+) refuse " + Proposal + " sans motif$")]
    public Task WhenSomeoneRejectsWithoutReason(string name, string altText, string pose, string contributor) =>
        Reject(name, proposals.IdOf(contributor, pose, altText), reason: null);

    [Given("^(\\w+) a refusé " + Proposal + " avec le motif " + Text + "$")]
    public async Task GivenSomeoneHasRejected(string name, string altText, string pose, string contributor, string reason)
    {
        await WhenSomeoneRejects(name, altText, pose, contributor, reason);
        await ShouldBeDecided();
    }

    // --- Outcome ------------------------------------------------------------------------------

    [Then("^" + Proposal + @" est acceptée sans ajustement par (\w+)$")]
    public Task ThenTheProposalIsAcceptedWithoutAdjustment(string altText, string pose, string contributor, string validator) =>
        ThenTheProposalIsAcceptedWithoutAdjustmentOn(altText, pose, contributor, validator, day: null);

    [Then("^" + Proposal + @" est acceptée sans ajustement par (\w+) le " + Day + "$")]
    public async Task ThenTheProposalIsAcceptedWithoutAdjustmentOn(string altText, string pose, string contributor, string validator, string? day)
    {
        var stored = await DecisionOn(altText, pose, contributor, validator, "accepted");
        stored.RetainedAltText.ShouldBe(stored.AltText);
        stored.RetainedCredit.ShouldBe(stored.Credit);
        stored.AdjustmentNote.ShouldBeNull();
        if (!string.IsNullOrEmpty(day)) ScenarioClock.DayOf(stored.DecidedAt!.Value).ShouldBe(day);
        (await ShouldBeDecided()).GetProperty("adjusted").GetBoolean().ShouldBeFalse();
    }

    [Then("^" + Proposal + @" est acceptée avec ajustements par (\w+)$")]
    public async Task ThenTheProposalIsAcceptedWithAdjustments(string altText, string pose, string contributor, string validator)
    {
        var stored = await DecisionOn(altText, pose, contributor, validator, "accepted");
        (stored.RetainedAltText, stored.RetainedCredit).ShouldNotBe((stored.AltText, stored.Credit));
        (await ShouldBeDecided()).GetProperty("adjusted").GetBoolean().ShouldBeTrue();
    }

    [Then("^la proposition garde le crédit proposé " + Text + " et le crédit retenu " + Text + "$")]
    public async Task ThenTheProposalKeepsBothCredits(string proposed, string retained)
    {
        var stored = await PosePhotoProposalsInDatabase.Of(decisions.OnPhoto.ShouldNotBeNull());
        stored.Credit.ShouldBe(proposed);
        stored.RetainedCredit.ShouldBe(retained);
    }

    [Then("^" + Proposal + " porte le message d'ajustement " + Text + "$")]
    public async Task ThenTheProposalCarriesTheNote(string altText, string pose, string contributor, string note)
    {
        await ShouldBeDecided();
        (await PosePhotoProposalsInDatabase.Of(proposals.IdOf(contributor, pose, altText))).AdjustmentNote.ShouldBe(note);
    }

    [Then("^" + Proposal + @" est refusée par (\w+) avec le motif " + Text + "$")]
    public async Task ThenTheProposalIsRejected(string altText, string pose, string contributor, string validator, string reason)
    {
        await ShouldBeDecided();
        var stored = await DecisionOn(altText, pose, contributor, validator, "rejected");
        stored.RejectionReason.ShouldBe(reason);
        stored.RetainedCredit.ShouldBeNull();
    }

    /// <summary>Q320: the published photo keeps the confirmation given by the contributor, with the date of the proposal.</summary>
    [Then(@"^la photo « ([^»]+) » de la pose ""([^""]+)"" garde la confirmation des droits donnée par (\w+) le " + Day + "$")]
    public async Task ThenThePublishedPhotoKeepsTheContributorsConfirmation(string altText, string pose, string contributor, string day)
    {
        _ = pose;
        var (confirmedBy, confirmedAt) = await PosePhotoProposalsInDatabase.RightsOfPublishedPhoto(altText);
        confirmedBy.ShouldBe(people[contributor].Email);
        ScenarioClock.DayOf(confirmedAt).ShouldBe(day);
    }

    private async Task<RecordedPhotoProposal> DecisionOn(string altText, string pose, string contributor, string validator, string status)
    {
        var stored = await PosePhotoProposalsInDatabase.Of(proposals.IdOf(contributor, pose, altText));
        stored.Status.ShouldBe(status);
        stored.DecidedBy.ShouldBe(people[validator].Email);
        return stored;
    }

    // --- Validation queue ---------------------------------------------------------------------

    [Then("la file de validation présente exactement les photos proposées suivantes :")]
    public async Task ThenTheQueuePresentsExactlyThePhotos(DataTable expected) =>
        (await QueuedPhotos()).Select(p => new PresentedPhoto(
                p.Pose?.Name, p.AltText, p.Credit, p.Contributor?.Email, p.SubmittedAt is { } at ? ScenarioClock.DayOf(at) : null, p.PhotoCount,
                p.Preview is not null))
            .ShouldBe(expected.Rows.Select(row => new PresentedPhoto(
                row["pose"], row["texte alternatif"], row["crédit"], row["contributeur"], row["soumise le"],
                int.Parse(row["photos de la pose"], System.Globalization.CultureInfo.InvariantCulture), row["aperçu"] == "oui")));

    [Then(@"^la file de validation présente la photo proposée « ([^»]+) » de la pose ""([^""]+)""$")]
    public async Task ThenTheQueuePresentsThePhoto(string altText, string pose) =>
        (await QueuedPhotos()).Where(p => p.AltText == altText && p.Pose?.Name == pose).ShouldHaveSingleItem();

    private async Task<IReadOnlyList<QueuedPhoto>> QueuedPhotos()
    {
        var response = consultation.Response.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, body);
        return [.. JsonSerializer.Deserialize<QueueResponse>(body, JsonSerializerOptions.Web)!.Proposals.Where(p => p.Kind == "pose-photo-proposal")];
    }

    // --- Adjustments --------------------------------------------------------------------------

    /// <summary>
    /// « corrigeant le texte alternatif en « … » et le crédit en « … » », « corrigeant le crédit en « … », avec le message « … » »,
    /// « corrigeant le texte alternatif par un texte de 201 caractères », « retirant le texte alternatif ».
    /// </summary>
    private static AcceptanceRequest Adjusting(string adjustments)
    {
        if (adjustments == "retirant le texte alternatif") return new AcceptanceRequest { AltText = "" };
        var request = new AcceptanceRequest();
        if (WithMessage().Match(adjustments) is { Success: true } message)
        {
            request = request with { Message = message.Groups["message"].Value };
            adjustments = adjustments[..message.Index];
        }

        foreach (Match adjustment in AdjustedField().Matches(adjustments))
        {
            var value = adjustment.Groups["text"].Success
                ? adjustment.Groups["text"].Value
                : new string('x', int.Parse(adjustment.Groups["length"].Value, System.Globalization.CultureInfo.InvariantCulture));
            request = adjustment.Groups["field"].Value == "le crédit" ? request with { Credit = value } : request with { AltText = value };
        }

        return request;
    }

    [GeneratedRegex(@"(?<field>le texte alternatif|le crédit) (?:en « ?(?<text>.*?) ?»|par un texte de (?<length>\d+) caractères)")]
    private static partial Regex AdjustedField();

    [GeneratedRegex(@", avec le message « ?(?<message>.*?) ?»$")]
    private static partial Regex WithMessage();

    // --- HTTP ---------------------------------------------------------------------------------

    private async Task Accept(string name, Guid id, AcceptanceRequest acceptance)
    {
        var client = await people.SignedInClient(name);
        decisions.OnPhotoProposal(
            await client.PostAsJsonAsync(new Uri($"/contribution/pose-photo-proposals/{id}/acceptance", UriKind.Relative), acceptance), id);
    }

    private async Task Reject(string name, Guid id, string? reason)
    {
        var client = await people.SignedInClient(name);
        decisions.OnPhotoProposal(
            await client.PostAsJsonAsync(new Uri($"/contribution/pose-photo-proposals/{id}/rejection", UriKind.Relative), new { reason }), id);
    }

    private async Task<JsonElement> ShouldBeDecided()
    {
        var response = decisions.Last.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, body);
        return JsonSerializer.Deserialize<JsonElement>(body);
    }

    // Black-box view of the HTTP contract (deliberately not the Api types). An absent member is left out of the request.
    private sealed record AcceptanceRequest
    {
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? AltText { get; init; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? Credit { get; init; }

        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public string? Message { get; init; }
    }

    private sealed record QueueResponse(IReadOnlyList<QueuedPhoto> Proposals);

    private sealed record PoseReference(Guid Id, string Name);

    private sealed record ContributorResponse(string? Email, bool? IsYou);

    private sealed record Sources(string Thumbnail, string Page, string Enlarged);

    private sealed record QueuedPhoto(
        string? Kind, Guid Id, PoseReference? Pose, int? PhotoCount, string? AltText, string? Credit, int? Width, int? Height, Sources? Preview,
        ContributorResponse? Contributor, DateTimeOffset? SubmittedAt);

    private sealed record PresentedPhoto(
        string? Pose, string? AltText, string? Credit, string? ContributorEmail, string? SubmittedOn, int? PhotoCount, bool HasPreview);
}
