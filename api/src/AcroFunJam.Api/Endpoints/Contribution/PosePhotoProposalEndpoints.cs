using System.Security.Claims;
using AcroFunJam.Api.Authorization;

using AcroFunJam.Api.Endpoints.Common;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Contribution.AcceptPosePhotoProposal;
using AcroFunJam.Application.Contribution.CountMyPendingPhotoProposals;
using AcroFunJam.Application.Contribution.GetMyProposals;
using AcroFunJam.Application.Contribution.GetPendingPoseProposals;
using AcroFunJam.Application.Contribution.GetProposedPhotoRendition;
using AcroFunJam.Application.Contribution.ProposePosePhoto;
using AcroFunJam.Application.Contribution.RejectPosePhotoProposal;
using AcroFunJam.Application.Contribution.WithdrawPosePhotoProposal;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;
using Microsoft.AspNetCore.Http.HttpResults;

namespace AcroFunJam.Api.Endpoints.Contribution;

/// <summary>
/// Proposing a photo of a published pose, following it and deciding on it (story 11, ADR 0042): the proposal in
/// <c>multipart/form-data</c> (poseId, file, altText, credit, rightsConfirmed), the pending count of the requester, the photo of a
/// pending proposal (served only to its contributor and to whoever may decide on it), the withdrawal, the acceptance and the rejection.
/// </summary>
internal static class PosePhotoProposalEndpoints
{
    /// <summary>
    /// The policy of the rate limiter of the proposals: 4 photos processed at the same time at most, 503 beyond (ADR 0042). It bounds
    /// the memory of the image processing; a refused sending does not count in the ceiling of the sendings per hour.
    /// </summary>
    public const string ProposalsLimit = "photo-proposals";

    public static RouteGroupBuilder MapPosePhotoProposalEndpoints(this RouteGroupBuilder contribution)
    {
        contribution.MapPost("/pose-photo-proposals", ProposePosePhoto)
            .WithName("ProposePosePhoto")
            .RequireAuthorization(Capabilities.CanPropose)
            // The site and the API share their origin and the cookie is SameSite=Strict (ADR 0011): no antiforgery token.
            .DisableAntiforgery()
            .WithMetadata(new RequestSizeLimitMetadata(PhotoForm.RequestLimit))
            .RequireRateLimiting(ProposalsLimit)
            .Accepts<IFormFile>("multipart/form-data")
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status413PayloadTooLarge)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        contribution.MapGet("/pose-photo-proposals/pending-count", CountMyPendingPhotoProposals)
            .WithName("CountMyPendingPhotoProposals")
            .RequireAuthorization(Capabilities.CanPropose)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        contribution.MapGet("/pose-photo-proposals/{id:guid}/photo/{size}", GetProposedPhoto)
            .WithName("GetProposedPhoto")
            // Anonymous at the routing: the aggregate decides who sees the photo, and whoever may not does not find it (Q318).
            .AllowAnonymous()
            .Produces(StatusCodes.Status200OK, contentType: "image/webp")
            .ProducesProblem(StatusCodes.Status404NotFound);

        contribution.MapDelete("/pose-photo-proposals/{id:guid}", WithdrawPosePhotoProposal)
            .WithName("WithdrawPosePhotoProposal")
            .RequireAuthorization(Capabilities.CanPropose)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        contribution.MapPost("/pose-photo-proposals/{id:guid}/acceptance", AcceptPosePhotoProposal)
            .WithName("AcceptPosePhotoProposal")
            .RequireAuthorization(Capabilities.CanValidate)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status422UnprocessableEntity);

        contribution.MapPost("/pose-photo-proposals/{id:guid}/rejection", RejectPosePhotoProposal)
            .WithName("RejectPosePhotoProposal")
            .RequireAuthorization(Capabilities.CanValidate)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        return contribution;
    }

    /// <summary>
    /// The form is read here (<see cref="PhotoForm"/>, as for an addition by a validator), so that a body over the limit is refused as
    /// <c>photo.too-large</c> (413); a missing or malformed pose is unknown to the catalog. Whether the photo is published directly is
    /// decided by the PosePhotoProposal aggregate.
    /// </summary>
    private static async Task<Results<Created<PosePhotoProposalResponse>, ProblemHttpResult>> ProposePosePhoto(
        HttpRequest request, ClaimsPrincipal contributor, ICommandHandler<ProposePosePhoto, PosePhotoProposalDto> handler, CancellationToken ct)
    {
        var form = await PhotoForm.Read(request, ct);
        if (form.IsFailure) return form.Error!.ToProblem();
        var pose = Guid.TryParse(request.Form["poseId"].FirstOrDefault(), out var poseId) ? poseId : Guid.Empty;

        var (content, altText, credit, rightsConfirmed) = form.Value!;
        var result = await handler.Handle(
            new ProposePosePhoto(ContributionEndpoints.ContributorOf(contributor), new PublishedPoseId(pose), content, altText, credit, rightsConfirmed), ct);
        if (result.IsFailure) return result.Error!.ToProblem();

        // No Location header: a proposal cannot be read back on its own (ADR 0018).
        var received = result.Value!;
        return TypedResults.Created((string?)null, new PosePhotoProposalResponse(
            received.Id.Value, ProposalStatusCodes.From(received.Status), new PoseReferenceResponse(received.Pose.Value, received.PoseName.Value),
            received.Photo.AltText?.Value, received.Photo.Credit.Value, received.Dimensions.Width, received.Dimensions.Height));
    }

    private static async Task<Results<Ok<PendingPhotoProposalsCountResponse>, ProblemHttpResult>> CountMyPendingPhotoProposals(
        ClaimsPrincipal contributor, IQueryHandler<CountMyPendingPhotoProposals, PendingPhotoProposalsCount> handler, CancellationToken ct)
    {
        var result = await handler.Handle(new CountMyPendingPhotoProposals(ContributionEndpoints.ContributorOf(contributor)), ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        return TypedResults.Ok(new PendingPhotoProposalsCountResponse(result.Value!.Count, result.Value.Max));
    }

    /// <summary>
    /// A size of a pending photo, never cached by anybody (Q318, ADR 0042): it may be withdrawn or rejected at any time, and is not
    /// public.
    /// </summary>
    private static async Task<Results<FileStreamHttpResult, ProblemHttpResult>> GetProposedPhoto(
        Guid id, string size, HttpContext http, IQueryHandler<GetProposedPhotoRendition, Stream> handler, CancellationToken ct)
    {
        if (RenditionOf(size) is not { } rendition) return ContributionErrors.ProposalNotFound.ToProblem();
        var viewer = http.User.Identity?.IsAuthenticated == true ? ContributionEndpoints.ContributorOf(http.User) : (ContributorId?)null;
        var content = await handler.Handle(new GetProposedPhotoRendition(new PosePhotoProposalId(id), rendition, viewer), ct);
        if (content.IsFailure) return content.Error!.ToProblem();

        http.Response.Headers.CacheControl = "private, no-store";
        http.Response.Headers.XContentTypeOptions = "nosniff";
        return TypedResults.Stream(content.Value!, "image/webp");
    }

    private static async Task<Results<NoContent, ProblemHttpResult>> WithdrawPosePhotoProposal(
        Guid id, ClaimsPrincipal contributor, ICommandHandler<WithdrawPosePhotoProposal, PosePhotoProposalId> handler, CancellationToken ct)
    {
        var withdrawn = await handler.Handle(new WithdrawPosePhotoProposal(new PosePhotoProposalId(id), ContributionEndpoints.ContributorOf(contributor)), ct);
        return withdrawn.IsFailure ? withdrawn.Error!.ToProblem() : TypedResults.NoContent();
    }

    /// <summary>
    /// An absent body, or an absent or null field, keeps the proposed value; an empty or blank alternative text removes it; a blank
    /// credit is refused (<c>photo.credit-required</c>). Whether the photo still has its place is decided by the Catalog.
    /// </summary>
    private static async Task<Results<Ok<AcceptedPosePhotoProposalResponse>, ProblemHttpResult>> AcceptPosePhotoProposal(
        Guid id,
        AcceptPosePhotoProposalRequest? request,
        ClaimsPrincipal validator,
        ICommandHandler<AcceptPosePhotoProposal, DecidedPosePhotoProposalDto> handler,
        CancellationToken ct)
    {
        var adjustments = PhotoAdjustments.Create(request?.AltText, request?.Credit);
        if (adjustments.IsFailure) return adjustments.Error!.ToProblem();
        var note = AdjustmentNote.Create(request?.Message);
        if (note.IsFailure) return note.Error!.ToProblem();

        var result = await handler.Handle(
            new AcceptPosePhotoProposal(new PosePhotoProposalId(id), ContributionEndpoints.ValidatorOf(validator), adjustments.Value!, note.Value), ct);
        if (result.IsFailure) return result.Error!.ToProblem();

        var accepted = result.Value!;
        var retained = accepted.Retained!;
        return TypedResults.Ok(new AcceptedPosePhotoProposalResponse(
            accepted.Id.Value, ProposalStatusCodes.From(accepted.Status), accepted.HasAdjustments,
            new PoseReferenceResponse(accepted.Pose.Value, accepted.PoseName.Value), retained.AltText?.Value, retained.Credit.Value));
    }

    private static async Task<Results<Ok<RejectedPoseProposalResponse>, ProblemHttpResult>> RejectPosePhotoProposal(
        Guid id,
        RejectPoseProposalRequest request,
        ClaimsPrincipal validator,
        ICommandHandler<RejectPosePhotoProposal, DecidedPosePhotoProposalDto> handler,
        CancellationToken ct)
    {
        var reason = RejectionReason.Create(request.Reason);
        if (reason.IsFailure) return reason.Error!.ToProblem();

        var result = await handler.Handle(
            new RejectPosePhotoProposal(new PosePhotoProposalId(id), ContributionEndpoints.ValidatorOf(validator), reason.Value!), ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        return TypedResults.Ok(new RejectedPoseProposalResponse(result.Value!.Id.Value, ProposalStatusCodes.From(result.Value.Status)));
    }

    internal static PendingPosePhotoProposalResponse ToResponse(PendingPosePhotoProposalDto photo) =>
        new(
            photo.Id.Value,
            new PoseReferenceResponse(photo.Pose.Value, photo.PoseName.Value),
            photo.PosePhotoCount,
            photo.Photo.AltText?.Value,
            photo.Photo.Credit.Value,
            photo.Dimensions.Width,
            photo.Dimensions.Height,
            ToResponse(photo.Preview)!,
            new ProposalContributorResponse(photo.ContributorEmail, photo.IsYou),
            photo.SubmittedAt);

    internal static MyPosePhotoProposalResponse ToResponse(MyPosePhotoProposalDto mine)
    {
        var photo = mine.Proposal;
        return new(
            photo.Id.Value,
            MyProposalStatusCodes.From(photo.Status),
            new PoseReferenceResponse(photo.Pose.Value, photo.PoseName.Value),
            photo.Photo.AltText?.Value,
            photo.Photo.Credit.Value,
            photo.Dimensions.Width,
            photo.Dimensions.Height,
            photo.SubmittedAt,
            photo.DecidedAt,
            ToResponse(photo.Adjustments),
            photo.Note?.Value,
            photo.Reason?.Value,
            ToResponse(mine.Preview),
            photo.RemovedFromPose);
    }

    /// <summary>Each adjusted text in its member, with both values (a removed alternative text is null); null when nothing was adjusted.</summary>
    private static PhotoAdjustmentsResponse? ToResponse(IReadOnlyList<PhotoFieldAdjustment> adjustments) =>
        adjustments.Count == 0
            ? null
            : adjustments.Aggregate(new PhotoAdjustmentsResponse(null, null), (response, adjustment) => adjustment switch
            {
                AltTextAdjustment altText => response with { AltText = new(altText.Proposed?.Value, altText.Retained?.Value) },
                PhotoCreditAdjustment credit => response with { Credit = new(credit.Proposed.Value, credit.Retained.Value) },
                _ => throw new System.Diagnostics.UnreachableException($"Unknown adjustment: {adjustment.GetType().Name}."),
            });

    private static PhotoSourcesResponse? ToResponse(PhotoSources? sources) =>
        sources is null ? null : new PhotoSourcesResponse(sources.Thumbnail, sources.Page, sources.Enlarged);

    private static PhotoRendition? RenditionOf(string size) => size switch
    {
        "thumbnail" => PhotoRendition.Thumbnail,
        "page" => PhotoRendition.Page,
        "enlarged" => PhotoRendition.Enlarged,
        _ => null,
    };
}

/// <summary>The addresses of the sizes of a pending photo proposal, served by <see cref="PosePhotoProposalEndpoints"/> (ADR 0042).</summary>
internal sealed class ApiProposedPhotoAddresses : IProposedPhotoAddresses
{
    public PhotoSources Of(PosePhotoProposalId proposal) => new(
        $"/contribution/pose-photo-proposals/{proposal.Value}/photo/thumbnail",
        $"/contribution/pose-photo-proposals/{proposal.Value}/photo/page",
        $"/contribution/pose-photo-proposals/{proposal.Value}/photo/enlarged");
}

/// <summary>The received photo proposal: its status, its pose under its current name, its normalised texts, its upright dimensions.</summary>
public sealed record PosePhotoProposalResponse(
    Guid Id, ProposalStatusCode Status, PoseReferenceResponse Pose, string? AltText, string Credit, int Width, int Height);

/// <summary>The photo proposals of the requester pending validation, out of <see cref="Max"/> at most (UX-61).</summary>
public sealed record PendingPhotoProposalsCountResponse(int Count, int Max);

/// <summary>
/// The acceptance of a photo proposal, with the texts the validator adjusts (ADR 0042): each field optional; absent or null keeps the
/// proposed value; "" removes the alternative text. <see cref="Message"/> is the optional adjustment note. Properties rather than
/// constructor parameters, so that the OpenAPI document marks every field as optional.
/// </summary>
public sealed record AcceptPosePhotoProposalRequest
{
    public string? AltText { get; init; }

    public string? Credit { get; init; }

    public string? Message { get; init; }
}

/// <summary>An accepted photo proposal: the retained photo, published on its pose, and whether it was adjusted.</summary>
public sealed record AcceptedPosePhotoProposalResponse(
    Guid Id, ProposalStatusCode Status, bool Adjusted, PoseReferenceResponse Pose, string? AltText, string Credit);

/// <summary>
/// A photo proposal pending validation (kind <c>pose-photo-proposal</c>): its pose under its current name and how many photos it has,
/// the texts and the upright dimensions of the photo, the addresses of its sizes, its contributor.
/// </summary>
public sealed record PendingPosePhotoProposalResponse(
    Guid Id,
    PoseReferenceResponse Pose,
    int PhotoCount,
    string? AltText,
    string Credit,
    int Width,
    int Height,
    PhotoSourcesResponse Preview,
    ProposalContributorResponse Contributor,
    DateTimeOffset SubmittedAt) : PendingProposalResponse;

/// <summary>
/// One of their photo proposals (« Mes propositions », kind <c>pose-photo-proposal</c>): the retained texts once accepted, the proposed
/// ones otherwise; the preview (none after a rejection, or once removed from the pose); never the validator.
/// </summary>
public sealed record MyPosePhotoProposalResponse(
    Guid Id,
    MyProposalStatusCode Status,
    PoseReferenceResponse Pose,
    string? AltText,
    string Credit,
    int Width,
    int Height,
    DateTimeOffset SubmittedAt,
    DateTimeOffset? DecidedAt,
    PhotoAdjustmentsResponse? Adjustments,
    string? Message,
    string? Reason,
    PhotoSourcesResponse? Preview,
    bool RemovedFromPose) : MyProposalResponse;

/// <summary>The texts of a photo a validator adjusted, each with its proposed and retained values; null when not adjusted.</summary>
public sealed record PhotoAdjustmentsResponse(OptionalTextAdjustmentResponse? AltText, OptionalTextAdjustmentResponse? Credit);
