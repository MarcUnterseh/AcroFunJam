using System.Security.Claims;
using AcroFunJam.Api.Authorization;
using AcroFunJam.Api.Endpoints.Common;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Repertoire.DeclareMastery;
using AcroFunJam.Application.Repertoire.GetMyRepertoire;
using AcroFunJam.Application.Repertoire.WithdrawMastery;
using AcroFunJam.Domain.Repertoire;
using Microsoft.AspNetCore.Http.HttpResults;

namespace AcroFunJam.Api.Endpoints.Repertoire;

/// <summary>
/// The repertoire of the signed-in practitioner (story 15, ADR 0043): GET /repertoire, and PUT (declare) or DELETE (withdraw) a practice
/// role of a pose or a transition, without body, 204, idempotent. The practitioner is always the one of the session (M13).
/// </summary>
public static class RepertoireEndpoints
{
    public static IEndpointRouteBuilder MapRepertoireEndpoints(this IEndpointRouteBuilder app)
    {
        var repertoire = app.MapGroup("/repertoire").WithTags("Repertoire").RequireAuthorization(Capabilities.CanKeepRepertoire);

        repertoire.MapGet("", GetMyRepertoire)
            .WithName("GetMyRepertoire")
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        repertoire.MapPut("/poses/{poseId:guid}/practice-roles/{role}", DeclarePoseMastery)
            .WithName("DeclarePoseMastery")
            .WithDeclarationProblems();
        repertoire.MapPut("/transitions/{transitionId:guid}/practice-roles/{role}", DeclareTransitionMastery)
            .WithName("DeclareTransitionMastery")
            .WithDeclarationProblems();
        repertoire.MapDelete("/poses/{poseId:guid}/practice-roles/{role}", WithdrawPoseMastery)
            .WithName("WithdrawPoseMastery")
            .WithWithdrawalProblems();
        repertoire.MapDelete("/transitions/{transitionId:guid}/practice-roles/{role}", WithdrawTransitionMastery)
            .WithName("WithdrawTransitionMastery")
            .WithWithdrawalProblems();

        return app;
    }

    private static RouteHandlerBuilder WithDeclarationProblems(this RouteHandlerBuilder builder) =>
        builder.WithWithdrawalProblems().ProducesProblem(StatusCodes.Status404NotFound);

    private static RouteHandlerBuilder WithWithdrawalProblems(this RouteHandlerBuilder builder) =>
        builder
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

    /// <summary>Private to its practitioner: never stored by any cache (M13).</summary>
    private static async Task<Results<Ok<RepertoireResponse>, ProblemHttpResult>> GetMyRepertoire(
        HttpContext http, IQueryHandler<GetMyRepertoire, PractitionerRepertoire> handler, CancellationToken ct)
    {
        var result = await handler.Handle(new GetMyRepertoire(PractitionerOf(http.User)), ct);
        if (result.IsFailure) return result.Error!.ToProblem();

        http.Response.Headers.CacheControl = "private, no-store";
        var repertoire = result.Value!;
        return TypedResults.Ok(new RepertoireResponse(
            [.. repertoire.Poses.Select(p => new MasteredPoseResponse(p.Pose.Id, p.Pose.Name.Value, Codes(p.Roles)))],
            [
                .. repertoire.Transitions.Select(t => new MasteredTransitionResponse(
                    t.Transition.Id, t.Transition.Name?.Value, Reference(t.Transition.From), Reference(t.Transition.To), Codes(t.Roles))),
            ]));
    }

    private static Task<Results<NoContent, ProblemHttpResult>> DeclarePoseMastery(
        Guid poseId, string role, ClaimsPrincipal practitioner, ICommandHandler<DeclareMastery, bool> handler, CancellationToken ct) =>
        Declare(CatalogItem.Pose(poseId), role, practitioner, handler, ct);

    private static Task<Results<NoContent, ProblemHttpResult>> DeclareTransitionMastery(
        Guid transitionId, string role, ClaimsPrincipal practitioner, ICommandHandler<DeclareMastery, bool> handler, CancellationToken ct) =>
        Declare(CatalogItem.Transition(transitionId), role, practitioner, handler, ct);

    private static Task<Results<NoContent, ProblemHttpResult>> WithdrawPoseMastery(
        Guid poseId, string role, ClaimsPrincipal practitioner, ICommandHandler<WithdrawMastery, bool> handler, CancellationToken ct) =>
        Withdraw(CatalogItem.Pose(poseId), role, practitioner, handler, ct);

    private static Task<Results<NoContent, ProblemHttpResult>> WithdrawTransitionMastery(
        Guid transitionId, string role, ClaimsPrincipal practitioner, ICommandHandler<WithdrawMastery, bool> handler, CancellationToken ct) =>
        Withdraw(CatalogItem.Transition(transitionId), role, practitioner, handler, ct);

    private static async Task<Results<NoContent, ProblemHttpResult>> Declare(
        CatalogItem item, string role, ClaimsPrincipal practitioner, ICommandHandler<DeclareMastery, bool> handler, CancellationToken ct)
    {
        var practiceRole = PracticeRole.FromCode(role);
        if (practiceRole.IsFailure) return practiceRole.Error!.ToProblem();
        var declared = await handler.Handle(new DeclareMastery(PractitionerOf(practitioner), item, practiceRole.Value!), ct);
        return declared.IsFailure ? declared.Error!.ToProblem() : TypedResults.NoContent();
    }

    private static async Task<Results<NoContent, ProblemHttpResult>> Withdraw(
        CatalogItem item, string role, ClaimsPrincipal practitioner, ICommandHandler<WithdrawMastery, bool> handler, CancellationToken ct)
    {
        var practiceRole = PracticeRole.FromCode(role);
        if (practiceRole.IsFailure) return practiceRole.Error!.ToProblem();
        var withdrawn = await handler.Handle(new WithdrawMastery(PractitionerOf(practitioner), item, practiceRole.Value!), ct);
        return withdrawn.IsFailure ? withdrawn.Error!.ToProblem() : TypedResults.NoContent();
    }

    /// <summary>The practitioner identifier carries the value of the account identifier, read from the session only (M13).</summary>
    private static PractitionerId PractitionerOf(ClaimsPrincipal principal) =>
        new(Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!));

    private static IReadOnlyList<string> Codes(IReadOnlyList<PracticeRole> roles) => [.. roles.Select(r => r.Code)];

    private static MasteredTransitionPoseResponse Reference(PublishedPose pose) => new(pose.Id, pose.Name.Value);
}

/// <summary>
/// The repertoire (ADR 0043), in the order of the repertoire, without any date. <c>practiceRoles</c> is never empty, base before flyer;
/// a client ignores a code it does not know.
/// </summary>
public sealed record RepertoireResponse(IReadOnlyList<MasteredPoseResponse> Poses, IReadOnlyList<MasteredTransitionResponse> Transitions);

/// <summary>A mastered pose, under its current name.</summary>
public sealed record MasteredPoseResponse(Guid Id, string Name, IReadOnlyList<string> PracticeRoles);

/// <summary>A mastered transition: its name (null when unnamed) and its poses under their current names.</summary>
public sealed record MasteredTransitionResponse(
    Guid Id, string? Name, MasteredTransitionPoseResponse FromPose, MasteredTransitionPoseResponse ToPose, IReadOnlyList<string> PracticeRoles);

/// <summary>A pose of a mastered transition.</summary>
public sealed record MasteredTransitionPoseResponse(Guid Id, string Name);
