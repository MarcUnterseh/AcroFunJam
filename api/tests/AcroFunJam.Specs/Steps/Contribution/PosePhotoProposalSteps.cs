using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using AcroFunJam.Specs.Support;
using AcroFunJam.Specs.Support.Catalog;
using AcroFunJam.Specs.Support.Contribution;
using AcroFunJam.Specs.Support.Identity;
using Reqnroll;

namespace AcroFunJam.Specs.Steps.Contribution;

/// <summary>
/// Story 11 « Proposer des photos d'une pose » through the HTTP contract (ADR 0042): POST /contribution/pose-photo-proposals
/// (multipart: poseId, file, altText, credit, rightsConfirmed), the pending count, the address of a pending photo, the withdrawal
/// and the photos in « Mes propositions ». A pose is found in the catalog list, as the website does; a photo by its alternative text.
/// </summary>
[Binding]
public sealed class PosePhotoProposalSteps(
    People people,
    Deployment deployment,
    ScenarioResponses responses,
    ScenarioClock clock,
    Consultation consultation,
    ScenarioProposals poseProposals,
    ScenarioPhotoProposals photoProposals)
{
    private const string File = "(" + TestPhotoFiles.Pattern + ")";

    /// <summary>« , avec le texte alternatif « … » et le crédit « … » », « , sans crédit »…, or nothing.</summary>
    private const string Details = "(.*)";

    private const string Day = @"(\d{4}-\d{2}-\d{2})";
    private const string Text = @"« ?(.*?) ?»";
    private const string OfThePhoto = @"la proposition de la photo « ([^»]+) » de la pose ""([^""]+)""";

    private static readonly Uri PhotoProposals = new("/contribution/pose-photo-proposals", UriKind.Relative);
    private static readonly Uri PendingCount = new("/contribution/pose-photo-proposals/pending-count", UriKind.Relative);
    private static readonly Uri MyProposals = new("/contribution/my-proposals", UriKind.Relative);

    // --- Proposing ----------------------------------------------------------------------------

    [When(@"^(\w+) propose pour la pose ""([^""]+)"" " + File + Details + "$")]
    public async Task WhenSomeoneProposes(string name, string pose, string file, string details) =>
        responses.Last = await Propose(name, await PoseIdOf(pose), pose, file, details);

    [When(@"^(\w+) propose le " + Day + @" pour la pose ""([^""]+)"" " + File + Details + "$")]
    public Task WhenSomeoneProposesOn(string name, string day, string pose, string file, string details)
    {
        clock.SetUtcNow(ScenarioClock.Parse(day));
        return WhenSomeoneProposes(name, pose, file, details);
    }

    /// <summary>« Alice propose le 2026-12-02 à 14 h 45 pour la pose … ».</summary>
    [When(@"^(\w+) propose le " + Day + @" à (\d{1,2}) h (\d{2}) pour la pose ""([^""]+)"" " + File + Details + "$")]
    public Task WhenSomeoneProposesAt(string name, string day, int hours, int minutes, string pose, string file, string details)
    {
        clock.SetUtcNow(At(day, hours, minutes));
        return WhenSomeoneProposes(name, pose, file, details);
    }

    [When(@"^un visiteur propose pour la pose ""([^""]+)"" " + File + "$")]
    public async Task WhenAVisitorProposes(string pose, string file)
    {
        using var visitor = deployment.Current.CreateClient();
        responses.Last = await Send(visitor, await PoseIdOf(pose), TestPhotoFiles.From(file), PhotoDetails.Parse(string.Empty));
    }

    [When(@"^(\w+) propose pour une pose qui n'existe pas dans le catalogue " + File + "$")]
    public async Task WhenSomeoneProposesForAnUnknownPose(string name, string file) =>
        responses.Last = await Propose(name, Guid.NewGuid(), "inconnue", file, string.Empty);

    [Given(@"^(\w+) a proposé pour la pose ""([^""]+)"" " + File + Details + "$")]
    public async Task GivenSomeoneHasProposed(string name, string pose, string file, string details)
    {
        await WhenSomeoneProposes(name, pose, file, details);
        await ShouldBeReceived();
    }

    [Given(@"^(\w+) a proposé le " + Day + @" pour la pose ""([^""]+)"" " + File + Details + "$")]
    public async Task GivenSomeoneHasProposedOn(string name, string day, string pose, string file, string details)
    {
        await WhenSomeoneProposesOn(name, day, pose, file, details);
        await ShouldBeReceived();
    }

    [Given(@"^(\w+) a (\d+) propositions de photo en attente de validation$")]
    public Task GivenSomeoneHasPendingPhotoProposals(string name, int count) => HasPending(name, count, among: null);

    [Given(@"^(\w+) a (\d+) propositions de photo en attente de validation, dont « ([^»]+) » pour la pose ""([^""]+)""$")]
    public Task GivenSomeoneHasPendingPhotoProposalsAmong(string name, int count, string altText, string pose) =>
        HasPending(name, count, (altText, pose));

    /// <summary>
    /// Q327: 20 sendings in half an hour, 12 of them withdrawn; at most 10 are pending at any time (Q317), hence a withdrawal before
    /// each sending beyond the tenth.
    /// </summary>
    [Given(@"^(\w+) a proposé (\d+) photos le " + Day + @" entre (\d{1,2}) h (\d{2}) et (\d{1,2}) h (\d{2}), puis en a retiré (\d+)$")]
    public async Task GivenSomeoneHasSentPhotosThenWithdrawn(
        string name, int sent, string day, int fromHours, int fromMinutes, int toHours, int toMinutes, int withdrawn)
    {
        var from = At(day, fromHours, fromMinutes);
        var step = (At(day, toHours, toMinutes) - from) / Math.Max(1, sent - 1);
        var pending = new Queue<Guid>();
        var withdrawals = 0;
        for (var n = 0; n < sent; n++)
        {
            clock.SetUtcNow(from + (step * n));
            if (pending.Count == 10)
            {
                await Withdrawn(name, pending.Dequeue());
                withdrawals++;
            }

            pending.Enqueue(await Proposed(name, Poses[n % Poses.Length], $"Photo envoyée {n + 1}"));
        }

        for (; withdrawals < withdrawn; withdrawals++) await Withdrawn(name, pending.Dequeue());
    }

    // --- Outcome of a proposal ----------------------------------------------------------------

    [Then("^" + OfThePhoto + @" par (\w+) est en attente de validation$")]
    public async Task ThenTheProposalIsPending(string altText, string pose, string name)
    {
        var received = await ShouldBeReceived();
        received.Status.ShouldBe("pending");
        received.Pose?.Name.ShouldBe(pose);
        received.AltText.ShouldBe(altText);
        received.Id.ShouldBe(photoProposals.IdOf(name, pose, altText));
    }

    [Then(@"^la proposition de la photo de la pose ""([^""]+)"" par (\w+) est en attente de validation, sans texte alternatif$")]
    public async Task ThenTheProposalIsPendingWithoutAltText(string pose, string name)
    {
        var received = await ShouldBeReceived();
        received.Status.ShouldBe("pending");
        received.Pose?.Name.ShouldBe(pose);
        received.AltText.ShouldBeNull();
        received.Id.ShouldBe(photoProposals.IdOf(name, pose, null));
    }

    [Then("^" + OfThePhoto + @" par (\w+) porte le crédit " + Text + "$")]
    public async Task ThenTheProposalCarriesTheCredit(string altText, string pose, string name, string credit)
    {
        var received = await ShouldBeReceived();
        received.AltText.ShouldBe(altText);
        received.Credit.ShouldBe(credit);
        received.Id.ShouldBe(photoProposals.IdOf(name, pose, altText));
    }

    [Then("^" + OfThePhoto + @" garde la confirmation des droits donnée par (\w+) le " + Day + "$")]
    public async Task ThenTheProposalKeepsTheRightsConfirmation(string altText, string pose, string name, string day)
    {
        var stored = await PosePhotoProposalsInDatabase.Of(photoProposals.IdOf(name, pose, altText));
        stored.ContributorEmail.ShouldBe(people[name].Email);
        ScenarioClock.DayOf(stored.RightsConfirmedAt).ShouldBe(day);
    }

    // --- The pending count (UX-61) ------------------------------------------------------------

    [When(@"^(\w+) consulte le nombre de ses propositions de photo en attente de validation$")]
    public async Task WhenSomeoneConsultsTheirPendingCount(string name) =>
        consultation.Response = await (await people.SignedInClient(name)).GetAsync(PendingCount);

    [Then(@"^(\w+) a (\d+) propositions de photo en attente de validation, sur (\d+) au plus$")]
    public async Task ThenSomeoneHasSoManyPending(string name, int count, int max)
    {
        _ = name;
        var response = consultation.Response.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, body);
        var pending = JsonSerializer.Deserialize<PendingCountResponse>(body, JsonSerializerOptions.Web)!;
        pending.ShouldBe(new PendingCountResponse(count, max));
    }

    // --- The address of a proposed photo (Q318) -----------------------------------------------

    [When(@"^(\w+) ouvre l'adresse de la photo proposée « ([^»]+) »$")]
    public async Task WhenSomeoneOpensTheAddress(string name, string altText)
    {
        _opener = name;
        responses.Last = await (await people.SignedInClient(name)).GetAsync(AddressOf(altText));
    }

    [When(@"^un visiteur ouvre l'adresse de la photo proposée « ([^»]+) »$")]
    public async Task WhenAVisitorOpensTheAddress(string altText)
    {
        using var visitor = deployment.Current.CreateClient();
        responses.Last = await visitor.GetAsync(AddressOf(altText));
    }

    [Then(@"^la photo proposée « ([^»]+) » est présentée$")]
    public async Task ThenTheProposedPhotoIsPresented(string altText)
    {
        _ = altText;
        var response = responses.Last.ShouldNotBeNull();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, await response.Content.ReadAsStringAsync());
        response.Content.Headers.ContentType?.MediaType.ShouldBe("image/webp");
        // ADR 0042: a pending photo is never kept by a cache, and never sniffed as another type.
        response.Headers.CacheControl.ShouldNotBeNull().ShouldSatisfyAllConditions(c => c.Private.ShouldBeTrue(), c => c.NoStore.ShouldBeTrue());
        response.Headers.GetValues("X-Content-Type-Options").ShouldBe(["nosniff"]);
    }

    [Then("la photo présentée ne contient aucune métadonnée")]
    public async Task ThenThePresentedPhotoHasNoMetadata()
    {
        var response = responses.Last.ShouldNotBeNull();
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        Encoding.ASCII.GetString(await response.Content.ReadAsByteArrayAsync()).ShouldBe(TestPhotoFiles.RenderedContent);
    }

    /// <summary>The dimensions of the photo once turned upright, as the validation queue presents them with the photo.</summary>
    [Then("la photo présentée est en portrait")]
    public async Task ThenThePresentedPhotoIsPortrait()
    {
        var response = responses.Last.ShouldNotBeNull();
        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        var opened = response.RequestMessage!.RequestUri!.AbsolutePath.Split('/')[3];
        var queue = await (await people.SignedInClient(_opener!)).GetFromJsonAsync<QueueResponse>(
            new Uri("/contribution/validation-queue", UriKind.Relative));
        var photo = queue!.Proposals.Single(p => p.Id == Guid.Parse(opened));
        photo.Height.ShouldNotBeNull().ShouldBeGreaterThan(photo.Width.ShouldNotBeNull());
    }

    /// <summary>The person who opened the address of a proposed photo in this scenario.</summary>
    private string? _opener;

    // --- Withdrawing (Q321) -------------------------------------------------------------------

    [Given(@"^(\w+) a retiré sa proposition de la photo « ([^»]+) » de la pose ""([^""]+)""$")]
    public async Task GivenSomeoneHasWithdrawn(string name, string altText, string pose)
    {
        await WhenSomeoneWithdraws(name, altText, pose);
        var response = responses.Last.ShouldNotBeNull();
        response.StatusCode.ShouldBe(HttpStatusCode.NoContent, await response.Content.ReadAsStringAsync());
    }

    [When(@"^(\w+) retire sa proposition de la photo « ([^»]+) » de la pose ""([^""]+)""$")]
    public async Task WhenSomeoneWithdraws(string name, string altText, string pose) =>
        responses.Last = await Withdraw(name, photoProposals.IdOf(name, pose, altText));

    [When(@"^(\w+) retire " + OfThePhoto + @" par (\w+)$")]
    public async Task WhenSomeoneWithdrawsTheProposalOf(string name, string altText, string pose, string contributor) =>
        responses.Last = await Withdraw(name, photoProposals.IdOf(contributor, pose, altText));

    [Then(@"^le retrait est impossible car (la proposition est introuvable|la proposition a déjà été traitée)$")]
    public async Task ThenTheWithdrawalIsImpossible(string reason)
    {
        var (status, code) = reason == "la proposition est introuvable"
            ? (HttpStatusCode.NotFound, "contribution.proposal-not-found")
            : (HttpStatusCode.Conflict, "contribution.proposal-already-decided");
        var response = responses.Last.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(status, body);
        JsonSerializer.Deserialize<JsonElement>(body).GetProperty("title").GetString().ShouldBe(code);
    }

    [Then("la file de validation ne présente aucune proposition")]
    public async Task ThenTheQueuePresentsNoProposal()
    {
        var response = consultation.Response.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, body);
        JsonSerializer.Deserialize<QueueResponse>(body, JsonSerializerOptions.Web)!.Proposals.ShouldBeEmpty();
    }

    // --- Mes propositions ---------------------------------------------------------------------

    [Then(@"^ses propositions ne présentent pas la photo « ([^»]+) »$")]
    public async Task ThenTheProposalsDoNotPresentThePhoto(string altText) =>
        (await MyPhotos()).ShouldNotContain(p => p.AltText == altText);

    [Then("ses propositions présentent exactement les photos suivantes :")]
    public async Task ThenTheProposalsPresentExactlyThePhotos(DataTable expected) =>
        (await MyPhotos()).Select(p => new PresentedPhoto(
                p.Pose?.Name, p.AltText, p.Credit, p.Status, p.SubmittedAt is { } at ? ScenarioClock.DayOf(at) : null, p.Preview is not null))
            .ShouldBe(expected.Rows.Select(row => new PresentedPhoto(
                row["pose"], Blank(row["texte alternatif"]), row["crédit"], StatusCode(row["statut"]), row["soumise le"], row["aperçu"] == "oui")));

    [Then(@"^la photo « ([^»]+) » de la pose ""([^""]+)"" présente l'ajustement du crédit " + Text + " → " + Text + "$")]
    public async Task ThenThePhotoPresentsTheCreditAdjustment(string altText, string pose, string proposed, string retained)
    {
        var mine = await MyPhoto(altText, pose);
        mine.Status.ShouldBe("accepted-with-adjustments");
        mine.Adjustments.ShouldBe(new PhotoAdjustmentsResponse(AltText: null, new Change(proposed, retained)));
        mine.Credit.ShouldBe(retained);
    }

    [Then(@"^la photo « ([^»]+) » de la pose ""([^""]+)"" est présentée comme refusée avec le motif " + Text + ", sans aperçu$")]
    public async Task ThenThePhotoIsPresentedAsRejected(string altText, string pose, string reason)
    {
        var mine = await MyPhoto(altText, pose);
        mine.Status.ShouldBe("rejected");
        mine.Reason.ShouldBe(reason);
        mine.Preview.ShouldBeNull();
    }

    [Then(@"^la photo « ([^»]+) » de la pose ""([^""]+)"" est présentée comme publiée directement$")]
    public async Task ThenThePhotoIsPresentedAsPublishedDirectly(string altText, string pose)
    {
        var mine = await MyPhoto(altText, pose);
        mine.Status.ShouldBe("published-directly");
        mine.DecidedAt.ShouldBeNull();
        mine.Preview.ShouldNotBeNull();
        mine.RemovedFromPose.ShouldBe(false);
    }

    [Then(@"^la photo « ([^»]+) » de la pose ""([^""]+)"" est présentée comme acceptée puis retirée de la pose, sans aperçu$")]
    public async Task ThenThePhotoIsPresentedAsRemovedFromThePose(string altText, string pose)
    {
        var mine = await MyPhoto(altText, pose);
        mine.Status.ShouldBe("accepted");
        mine.RemovedFromPose.ShouldBe(true);
        mine.Preview.ShouldBeNull();
    }

    [Then(@"^ses propositions présentent la photo « ([^»]+) » de la pose ""([^""]+)""$")]
    public async Task ThenTheProposalsPresentThePhoto(string altText, string pose) => await MyPhoto(altText, pose);

    // --- HTTP ---------------------------------------------------------------------------------

    private static readonly string[] Poses = ["Bird", "Throne", "Folded Leaf", "Reverse Bird"];

    private async Task HasPending(string name, int count, (string AltText, string Pose)? among)
    {
        for (var n = 1; n <= count; n++)
        {
            if (n == 1 && among is { } first) await Proposed(name, first.Pose, first.AltText);
            else await Proposed(name, Poses[n % Poses.Length], $"Photo en attente {n}");
        }
    }

    private async Task<Guid> Proposed(string name, string pose, string altText)
    {
        responses.Last = await Propose(name, await PoseIdOf(pose), pose, "une photo JPEG de 2 Mo de 1600×1200", $", avec le texte alternatif « {altText} »");
        return (await ShouldBeReceived()).Id;
    }

    private async Task Withdrawn(string name, Guid id)
    {
        var response = await Withdraw(name, id);
        response.StatusCode.ShouldBe(HttpStatusCode.NoContent, await response.Content.ReadAsStringAsync());
    }

    private async Task<HttpResponseMessage> Withdraw(string name, Guid id) =>
        await (await people.SignedInClient(name)).DeleteAsync(new Uri($"/contribution/pose-photo-proposals/{id}", UriKind.Relative));

    private Uri AddressOf(string altText) => new($"/contribution/pose-photo-proposals/{photoProposals.IdOf(altText)}/photo/page", UriKind.Relative);

    /// <summary>Sends the proposal and remembers the id of a received one, by contributor, pose and alternative text.</summary>
    private async Task<HttpResponseMessage> Propose(string name, Guid poseId, string pose, string file, string details)
    {
        var form = PhotoDetails.Parse(details);
        var response = await Send(await people.SignedInClient(name), poseId, TestPhotoFiles.From(file), form);
        if (response.StatusCode == HttpStatusCode.Created)
        {
            var received = JsonSerializer.Deserialize<PhotoProposalResponse>(await response.Content.ReadAsStringAsync(), JsonSerializerOptions.Web)!;
            photoProposals.Received(name, pose, received.AltText, received.Id);
        }

        return response;
    }

    private static async Task<HttpResponseMessage> Send(HttpClient client, Guid pose, byte[] content, (string? AltText, string? Credit, bool Rights) form)
    {
        using var multipart = new MultipartFormDataContent();
        multipart.Add(new StringContent(pose.ToString()), "poseId");
        if (content.Length > 0) multipart.Add(new ByteArrayContent(content), "file", "photo.jpg");
        if (form.AltText is not null) multipart.Add(new StringContent(form.AltText), "altText");
        if (form.Credit is not null) multipart.Add(new StringContent(form.Credit), "credit");
        multipart.Add(new StringContent(form.Rights ? "true" : "false"), "rightsConfirmed");
        return await client.PostAsync(PhotoProposals, multipart);
    }

    private async Task<PhotoProposalResponse> ShouldBeReceived()
    {
        var response = responses.Last.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.Created, body);
        return JsonSerializer.Deserialize<PhotoProposalResponse>(body, JsonSerializerOptions.Web)!;
    }

    /// <summary>A published pose by its catalog identifier; a pose still pending validation by its proposal identifier, unknown to the catalog.</summary>
    private async Task<Guid> PoseIdOf(string pose)
    {
        using var visitor = deployment.Current.CreateClient();
        var list = await visitor.GetFromJsonAsync<PoseListResponse>(new Uri("/catalog/poses", UriKind.Relative));
        return list!.Poses.SingleOrDefault(p => p.Name == pose)?.Id
            ?? poseProposals.AnyIdOf(pose)
            ?? throw new InvalidOperationException($"La pose « {pose} » n'est ni publiée ni proposée dans ce scénario.");
    }

    private async Task<MyPhotoResponse> MyPhoto(string altText, string pose) =>
        (await MyPhotos()).Where(p => p.AltText == altText && p.Pose?.Name == pose).ShouldHaveSingleItem();

    private async Task<IReadOnlyList<MyPhotoResponse>> MyPhotos()
    {
        var response = consultation.Response.ShouldNotBeNull();
        var body = await response.Content.ReadAsStringAsync();
        response.StatusCode.ShouldBe(HttpStatusCode.OK, body);
        response.RequestMessage!.RequestUri!.AbsolutePath.ShouldBe(MyProposals.OriginalString);
        return [.. JsonSerializer.Deserialize<MyProposalsResponse>(body, JsonSerializerOptions.Web)!.Proposals.Where(p => p.Kind == "pose-photo-proposal")];
    }

    private static DateTimeOffset At(string day, int hours, int minutes) =>
        ScenarioClock.Parse($"{day} {hours.ToString("00", CultureInfo.InvariantCulture)}:{minutes.ToString("00", CultureInfo.InvariantCulture)}");

    private static string? Blank(string value) => string.IsNullOrWhiteSpace(value) ? null : value;

    private static string StatusCode(string label) => label switch
    {
        "en attente de validation" => "pending",
        "acceptée" => "accepted",
        "acceptée avec ajustements" => "accepted-with-adjustments",
        "refusée" => "rejected",
        "publiée directement" => "published-directly",
        _ => throw new ArgumentOutOfRangeException(nameof(label), label, "Statut inconnu."),
    };

    // Black-box view of the HTTP contract (deliberately not the Api types).
    private sealed record PoseReference(Guid Id, string Name);

    private sealed record PhotoProposalResponse(Guid Id, string Status, PoseReference? Pose, string? AltText, string? Credit, int? Width, int? Height);

    private sealed record PendingCountResponse(int Count, int Max);

    private sealed record PoseListResponse(IReadOnlyList<PoseSummaryResponse> Poses);

    private sealed record PoseSummaryResponse(Guid Id, string Name);

    private sealed record QueueResponse(IReadOnlyList<QueuedResponse> Proposals);

    private sealed record QueuedResponse(string? Kind, Guid Id, int? Width, int? Height);

    private sealed record MyProposalsResponse(IReadOnlyList<MyPhotoResponse> Proposals);

    private sealed record Sources(string Thumbnail, string Page, string Enlarged);

    private sealed record MyPhotoResponse(
        string? Kind, Guid Id, string? Status, PoseReference? Pose, string? AltText, string? Credit, DateTimeOffset? SubmittedAt, DateTimeOffset? DecidedAt,
        PhotoAdjustmentsResponse? Adjustments, string? Message, string? Reason, Sources? Preview, bool? RemovedFromPose);

    private sealed record PhotoAdjustmentsResponse(Change? AltText, Change? Credit);

    private sealed record Change(string? Proposed, string? Retained);

    private sealed record PresentedPhoto(string? Pose, string? AltText, string? Credit, string? Status, string? SubmittedOn, bool HasPreview);
}
