using AcroFunJam.Application.Catalog.GetPosePage;
using AcroFunJam.Application.Catalog.ListPublishedPoses;
using AcroFunJam.Application.Catalog.ListPublishedTransitions;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Application.Common;
using AcroFunJam.Api.Endpoints.Common;
using AcroFunJam.Api.Authorization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.HttpResults;

namespace AcroFunJam.Api.Endpoints.Catalog;

public static class CatalogEndpoints
{
    public static IEndpointRouteBuilder MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        var catalog = app.MapGroup("/catalog").WithTags("Catalog");

        catalog.MapGet("/poses", ListPublishedPoses)
            .WithName("ListPublishedPoses")
            .AllowAnonymous();

        catalog.MapGet("/transitions", ListPublishedTransitions)
            .WithName("ListPublishedTransitions")
            .AllowAnonymous();

        catalog.MapGet("/poses/{id:guid}", GetPublishedPose)
            .WithName("GetPublishedPose")
            .AllowAnonymous()
            .ProducesProblem(StatusCodes.Status404NotFound);

        catalog.MapTagEndpoints();
        catalog.MapPhotoEndpoints();
        catalog.MapVideoEndpoints();

        return app;
    }

    private static async Task<Results<Ok<PoseListResponse>, ProblemHttpResult>> ListPublishedPoses(
        IQueryHandler<ListPublishedPoses, IReadOnlyList<CatalogPose>> handler,
        CancellationToken ct)
    {
        var result = await handler.Handle(new ListPublishedPoses(), ct);
        if (result.IsFailure)
        {
            return TypedResults.Problem(detail: result.Error!.Message, title: result.Error.Code);
        }

        return TypedResults.Ok(new PoseListResponse([.. result.Value!.Select(ToResponse)]));
    }

    /// <summary>
    /// The published transitions (story 15b, ADR 0044), in the order of the domain; public and the same for everyone, as the list of
    /// the poses: no Cache-Control.
    /// </summary>
    private static async Task<Ok<TransitionListResponse>> ListPublishedTransitions(
        IQueryHandler<ListPublishedTransitions, IReadOnlyList<CatalogTransition>> handler,
        CancellationToken ct)
    {
        var result = await handler.Handle(new ListPublishedTransitions(), ct);
        return TypedResults.Ok(new TransitionListResponse([.. result.Value!.Select(ToResponse)]));
    }

    private static CatalogTransitionResponse ToResponse(CatalogTransition transition) =>
        new(
            transition.Id.Value,
            transition.Name?.Value,
            new TransitionPoseResponse(transition.From.Id.Value, transition.From.Name.Value),
            new TransitionPoseResponse(transition.To.Id.Value, transition.To.Name.Value),
            DifficultyCodes.From(transition.Difficulty.Base),
            DifficultyCodes.From(transition.Difficulty.Flyer));

    /// <summary>
    /// The page of a published pose (story 7, ADR 0030): the pose with its version, to start a revision of it (story 6, ADR 0024),
    /// and its transitions from and to it, in the order of the domain. The videos of the transitions depend on the caller (story 12,
    /// ADR 0041): whoever manages the videos, as the policy evaluates it, sees them all; a visitor the ready ones only. Hence no
    /// shared cache.
    /// </summary>
    private static async Task<Results<Ok<PublishedPoseResponse>, ProblemHttpResult>> GetPublishedPose(
        Guid id,
        HttpContext http,
        IAuthorizationService authorization,
        IQueryHandler<GetPosePage, PosePage> handler,
        CancellationToken ct)
    {
        var managesVideos = http.User.Identity?.IsAuthenticated == true &&
                            (await authorization.AuthorizeAsync(http.User, Capabilities.CanManageVideos)).Succeeded;
        var result = await handler.Handle(
            new GetPosePage(new PoseId(id)) { Audience = managesVideos ? VideoAudience.Manager : VideoAudience.Visitor }, ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        http.Response.Headers.CacheControl = "private, no-cache";

        var pose = result.Value!;
        return TypedResults.Ok(new PublishedPoseResponse(
            pose.Id.Value,
            pose.Name.Value,
            DifficultyCodes.From(pose.Difficulty.Base),
            DifficultyCodes.From(pose.Difficulty.Flyer),
            pose.Flow.CanStartFlow,
            pose.Flow.CanEndFlow,
            pose.Version.Value,
            [.. pose.TransitionsFrom.Select(t => ToResponse(pose, t))],
            [.. pose.TransitionsTo.Select(t => ToResponse(pose, t))],
            [.. pose.PoseTags.Select(ToResponse)],
            pose.HasPendingRevision,
            [.. pose.Photos.Select(PhotoEndpoints.ToResponse)]));
    }

    private static LinkedTransitionResponse ToResponse(PosePage page, LinkedTransition transition) =>
        new(
            transition.Id.Value,
            new OtherPoseResponse(transition.OtherPose.Value, transition.OtherPoseName.Value),
            transition.Name?.Value,
            DifficultyCodes.From(transition.Difficulty.Base),
            DifficultyCodes.From(transition.Difficulty.Flyer),
            transition.Description?.Value,
            [.. page.TagsOf(transition).Select(ToResponse)],
            [.. page.VideosOf(transition).Select(VideoEndpoints.ToResponse)]);

    private static TransitionTagResponse ToResponse(PresentedTag tag) => new(tag.Id.Value, tag.Name.Value, tag.Description.Value);

    private static PoseSummaryResponse ToResponse(CatalogPose catalogPose)
    {
        var pose = catalogPose.Pose;
        return new(
            pose.Id.Value,
            pose.Name.Value,
            DifficultyCodes.From(pose.BaseDifficulty),
            DifficultyCodes.From(pose.FlyerDifficulty),
            pose.Flow.CanStartFlow,
            pose.Flow.CanEndFlow,
            [.. catalogPose.Tags.Select(t => new NamedTagResponse(t.Id.Value, t.Name.Value))],
            catalogPose.Thumbnail);
    }
}
