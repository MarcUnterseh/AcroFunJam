using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using AcroFunJam.Api.Tests.Contribution;
using AcroFunJam.Application.Catalog.PublishPose;
using AcroFunJam.Application.Catalog.PublishTransition;
using AcroFunJam.Application.Common;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Identity;
using AcroFunJam.Domain.SharedKernel;
using AcroFunJam.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace AcroFunJam.Api.Tests.Repertoire;

/// <summary>
/// The repertoire through the HTTP contract (story 15, ADR 0043): PUT and DELETE of a practice role of a pose or a transition, without
/// body, 204 and idempotent; GET /repertoire, private and never cached. On the real Api and a real PostgreSQL.
/// </summary>
[Trait("Category", "Integration")]
public sealed class RepertoireEndpointsTests(ApiWithDatabase api) : IClassFixture<ApiWithDatabase>
{
    private static readonly Uri RepertoireUri = new("/repertoire", UriKind.Relative);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static Uri PoseRole(PoseId pose, string role) => new($"/repertoire/poses/{pose.Value}/practice-roles/{role}", UriKind.Relative);

    private static Uri TransitionRole(TransitionId transition, string role) =>
        new($"/repertoire/transitions/{transition.Value}/practice-roles/{role}", UriKind.Relative);

    /// <summary>Publishes a pose under a unique name (the database is shared by the tests of the class).</summary>
    private async Task<(PoseId Id, string Name)> APublishedPose(string prefix)
    {
        var name = $"{prefix} {Guid.NewGuid():N}"[..20];
        using var scope = api.Services.CreateScope();
        var publish = scope.ServiceProvider.GetRequiredService<ICommandHandler<PublishPose, PoseId>>();
        var published = await publish.Handle(new PublishPose(
            PoseName.Create(name).Value!, Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Beginner).Value!,
            FlowBoundaries.Create(true, true).Value!, Source: null), Ct);
        return (published.Value, name);
    }

    private async Task<TransitionId> APublishedTransition(PoseId from, PoseId to, string? name = null)
    {
        using var scope = api.Services.CreateScope();
        var publish = scope.ServiceProvider.GetRequiredService<ICommandHandler<PublishTransition, TransitionId>>();
        var published = await publish.Handle(new PublishTransition(
            from, to, TransitionName.CreateOptional(name).Value, Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Beginner).Value!,
            null, Source: null, []), Ct);
        published.IsSuccess.ShouldBeTrue(published.Error?.Code);
        return published.Value;
    }

    private static async Task<JsonElement> Repertoire(HttpClient client)
    {
        var response = await client.GetAsync(RepertoireUri, Ct);
        response.StatusCode.ShouldBe(HttpStatusCode.OK, await response.Content.ReadAsStringAsync(Ct));
        return await response.Content.ReadFromJsonAsync<JsonElement>(Ct);
    }

    private static string[] Roles(JsonElement item) => [.. item.GetProperty("practiceRoles").EnumerateArray().Select(r => r.GetString()!)];

    [Fact]
    public async Task PutPracticeRole_Should_Return204_When_PoseDeclared()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (bird, name) = await APublishedPose("Bird");

        var response = await alice.PutAsync(PoseRole(bird, "flyer"), null, Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent, await response.Content.ReadAsStringAsync(Ct));
        var pose = (await Repertoire(alice)).GetProperty("poses").EnumerateArray().ShouldHaveSingleItem();
        pose.GetProperty("id").GetGuid().ShouldBe(bird.Value);
        pose.GetProperty("name").GetString().ShouldBe(name);
        Roles(pose).ShouldBe(["flyer"]);
    }

    [Fact]
    public async Task PutPracticeRole_Should_Return204AndChangeNothing_When_AlreadyDeclared()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (bird, _) = await APublishedPose("Bird");
        await alice.PutAsync(PoseRole(bird, "base"), null, Ct);

        var response = await alice.PutAsync(PoseRole(bird, "base"), null, Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent);
        Roles((await Repertoire(alice)).GetProperty("poses")[0]).ShouldBe(["base"]);
    }

    [Fact]
    public async Task DeletePracticeRole_Should_Return204_When_MasteryAbsent()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;

        var response = await alice.DeleteAsync(PoseRole(new PoseId(Guid.NewGuid()), "flyer"), Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.NoContent, await response.Content.ReadAsStringAsync(Ct));
    }

    [Fact]
    public async Task DeletePracticeRole_Should_KeepTheOtherRole_When_OneRoleWithdrawn()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (bird, _) = await APublishedPose("Bird");
        await alice.PutAsync(PoseRole(bird, "base"), null, Ct);
        await alice.PutAsync(PoseRole(bird, "flyer"), null, Ct);

        (await alice.DeleteAsync(PoseRole(bird, "base"), Ct)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        Roles((await Repertoire(alice)).GetProperty("poses")[0]).ShouldBe(["flyer"]);
    }

    [Fact]
    public async Task PutPracticeRole_Should_Return204_When_TransitionDeclared()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (star, starName) = await APublishedPose("Star");
        var ninjaStar = await APublishedTransition(star, star, "Ninja Star");

        (await alice.PutAsync(TransitionRole(ninjaStar, "base"), null, Ct)).StatusCode.ShouldBe(HttpStatusCode.NoContent);

        var repertoire = await Repertoire(alice);
        repertoire.GetProperty("poses").GetArrayLength().ShouldBe(0);
        var transition = repertoire.GetProperty("transitions").EnumerateArray().ShouldHaveSingleItem();
        transition.GetProperty("id").GetGuid().ShouldBe(ninjaStar.Value);
        transition.GetProperty("name").GetString().ShouldBe("Ninja Star");
        transition.GetProperty("fromPose").GetProperty("id").GetGuid().ShouldBe(star.Value);
        transition.GetProperty("fromPose").GetProperty("name").GetString().ShouldBe(starName);
        transition.GetProperty("toPose").GetProperty("name").GetString().ShouldBe(starName);
        Roles(transition).ShouldBe(["base"]);
    }

    [Fact]
    public async Task PutPracticeRole_Should_Return404PoseNotFound_When_PoseNotPublished()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;

        var response = await alice.PutAsync(PoseRole(new PoseId(Guid.NewGuid()), "base"), null, Ct);

        await response.ShouldBeAProblem(HttpStatusCode.NotFound, "repertoire.pose-not-found");
    }

    [Fact]
    public async Task PutPracticeRole_Should_Return404TransitionNotFound_When_TransitionNotPublished()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (bird, _) = await APublishedPose("Bird");

        // A pose identifier is no transition (M5).
        var response = await alice.PutAsync(TransitionRole(new TransitionId(bird.Value), "base"), null, Ct);

        await response.ShouldBeAProblem(HttpStatusCode.NotFound, "repertoire.transition-not-found");
    }

    [Theory]
    [InlineData("spotter")]
    [InlineData("Base")]
    public async Task PutPracticeRole_Should_Return400UnknownPracticeRole_When_RoleUnknown(string role)
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (bird, _) = await APublishedPose("Bird");

        await (await alice.PutAsync(PoseRole(bird, role), null, Ct)).ShouldBeAProblem(HttpStatusCode.BadRequest, "repertoire.unknown-practice-role");
        await (await alice.DeleteAsync(PoseRole(bird, role), Ct)).ShouldBeAProblem(HttpStatusCode.BadRequest, "repertoire.unknown-practice-role");
    }

    [Fact]
    public async Task Should_Return401_When_Visitor()
    {
        using var visitor = api.CreateBrowserClient();
        var pose = new PoseId(Guid.NewGuid());

        (await visitor.GetAsync(RepertoireUri, Ct)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await visitor.PutAsync(PoseRole(pose, "base"), null, Ct)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
        (await visitor.DeleteAsync(PoseRole(pose, "base"), Ct)).StatusCode.ShouldBe(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Should_Return401AccountDeleted_When_AccountDeleted()
    {
        var (alice, email) = await api.SignedIn(Role.User);
        using var _ = alice;
        using (var scope = api.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<AcroFunJamDbContext>().Users.Where(u => u.Email == email).ExecuteDeleteAsync(Ct);
        }

        await (await alice.PutAsync(PoseRole(new PoseId(Guid.NewGuid()), "base"), null, Ct))
            .ShouldBeAProblem(HttpStatusCode.Unauthorized, "identity.account-deleted");
        await (await alice.GetAsync(RepertoireUri, Ct)).ShouldBeAProblem(HttpStatusCode.Unauthorized, "identity.account-deleted");
    }

    [Theory]
    [InlineData("validator")]
    [InlineData("administrator")]
    public async Task PutPracticeRole_Should_Return204_When_AnyRoleKeepsARepertoire(string role)
    {
        var (someone, _) = await api.SignedIn(Role.FromCode(role).Value!);
        using var _ = someone;
        var (throne, _) = await APublishedPose("Throne");

        (await someone.PutAsync(PoseRole(throne, "base"), null, Ct)).StatusCode.ShouldBe(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task GetRepertoire_Should_ListPosesThenTransitionsInRepertoireOrder_When_Mastered()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        var (throne, _) = await APublishedPose("Throne");
        var (bird, _) = await APublishedPose("Bird");
        var unnamed = await APublishedTransition(throne, bird);
        var named = await APublishedTransition(throne, bird, "Pop");
        var backwards = await APublishedTransition(bird, throne);
        foreach (var transition in new[] { named, unnamed, backwards }) await alice.PutAsync(TransitionRole(transition, "flyer"), null, Ct);
        await alice.PutAsync(PoseRole(throne, "flyer"), null, Ct);
        await alice.PutAsync(PoseRole(throne, "base"), null, Ct);
        await alice.PutAsync(PoseRole(bird, "base"), null, Ct);

        var repertoire = await Repertoire(alice);

        repertoire.GetProperty("poses").EnumerateArray().Select(p => p.GetProperty("id").GetGuid()).ShouldBe([bird.Value, throne.Value]);
        Roles(repertoire.GetProperty("poses")[1]).ShouldBe(["base", "flyer"]);
        repertoire.GetProperty("transitions").EnumerateArray().Select(t => t.GetProperty("id").GetGuid())
            .ShouldBe([backwards.Value, unnamed.Value, named.Value]);
        repertoire.GetProperty("transitions")[1].GetProperty("name").ValueKind.ShouldBe(JsonValueKind.Null);
    }

    [Fact]
    public async Task GetRepertoire_Should_BeEmpty_When_NothingDeclared()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;

        var repertoire = await Repertoire(alice);

        repertoire.GetProperty("poses").GetArrayLength().ShouldBe(0);
        repertoire.GetProperty("transitions").GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task GetRepertoire_Should_SetPrivateNoStore_When_Answering()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;

        var response = await alice.GetAsync(RepertoireUri, Ct);

        response.Headers.CacheControl.ShouldNotBeNull().Private.ShouldBeTrue();
        response.Headers.CacheControl.NoStore.ShouldBeTrue();
    }

    [Fact]
    public async Task GetRepertoire_Should_NotPresentTheMasteriesOfOthers_When_TheyHaveSome()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        var (chloe, _) = await api.SignedIn(Role.User);
        using var _ = alice;
        using var __ = chloe;
        var (bird, _) = await APublishedPose("Bird");
        await alice.PutAsync(PoseRole(bird, "base"), null, Ct);

        (await Repertoire(chloe)).GetProperty("poses").GetArrayLength().ShouldBe(0);
    }

    [Fact]
    public async Task Me_Should_ListKeepRepertoire_When_User()
    {
        var (alice, _) = await api.SignedIn(Role.User);
        using var _ = alice;

        var me = await alice.GetFromJsonAsync<JsonElement>(new Uri("/me", UriKind.Relative), Ct);

        me.GetProperty("capabilities").EnumerateArray().Select(c => c.GetString()).ShouldBe(["propose", "keep-repertoire"]);
    }
}
