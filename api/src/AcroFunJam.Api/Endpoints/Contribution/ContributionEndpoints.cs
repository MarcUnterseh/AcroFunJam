using System.Diagnostics;
using System.Security.Claims;
using System.Text.Json.Serialization;
using AcroFunJam.Api.Authorization;
using AcroFunJam.Api.Endpoints.Common;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Contribution.AcceptPoseProposal;
using AcroFunJam.Application.Contribution.CountPendingPoseProposals;
using AcroFunJam.Application.Contribution.GetMyProposals;
using AcroFunJam.Application.Contribution.GetPendingPoseProposals;
using AcroFunJam.Application.Contribution.ProposePose;
using AcroFunJam.Application.Contribution.RejectPoseProposal;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;
using Microsoft.AspNetCore.Http.HttpResults;

namespace AcroFunJam.Api.Endpoints.Contribution;

public static class ContributionEndpoints
{

    public static IEndpointRouteBuilder MapContributionEndpoints(this IEndpointRouteBuilder app)
    {
        var contribution = app.MapGroup("/contribution").WithTags("Contribution");

        contribution.MapPost("/pose-proposals", ProposePose)
            .WithName("ProposePose")
            .RequireAuthorization(Capabilities.CanPropose)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status409Conflict);

        contribution.MapGet("/validation-queue", GetValidationQueue)
            .WithName("GetValidationQueue")
            .RequireAuthorization(Capabilities.CanValidate)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        contribution.MapGet("/validation-queue/count", CountPendingProposals)
            .WithName("CountPendingPoseProposals")
            .RequireAuthorization(Capabilities.CanValidate)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        contribution.MapPost("/pose-proposals/{id:guid}/acceptance", AcceptPoseProposal)
            .WithName("AcceptPoseProposal")
            .RequireAuthorization(Capabilities.CanValidate)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status422UnprocessableEntity);

        contribution.MapPost("/pose-proposals/{id:guid}/rejection", RejectPoseProposal)
            .WithName("RejectPoseProposal")
            .RequireAuthorization(Capabilities.CanValidate)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        // Pose proposals and revision proposals together (ADR 0027): replaces /my-pose-proposals of story 5.
        contribution.MapGet("/my-proposals", GetMyProposals)
            .WithName("GetMyProposals")
            .RequireAuthorization(Capabilities.CanPropose)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        contribution.MapPoseRevisionEndpoints();
        contribution.MapTransitionEndpoints();
        contribution.MapPosePhotoProposalEndpoints();

        return app;
    }

    private static MyPoseProposalResponse ToResponse(MyPoseProposal proposal, TagNames names) =>
        new(
            proposal.Id.Value,
            MyProposalStatusCodes.From(proposal.Status),
            proposal.Name.Value,
            DifficultyCodes.From(proposal.Difficulty.Base),
            DifficultyCodes.From(proposal.Difficulty.Flyer),
            proposal.Flow.CanStartFlow,
            proposal.Flow.CanEndFlow,
            proposal.SubmittedAt,
            proposal.DecidedAt,
            ToResponse(proposal.Adjustments, names),
            proposal.Note?.Value,
            proposal.Reason?.Value,
            names.Of(proposal.Tags));

    /// <summary>Each kind of proposal with its own shape, told apart by <c>kind</c> (ADR 0027).</summary>
    private static async Task<Results<Ok<MyProposalsResponse>, ProblemHttpResult>> GetMyProposals(
        ClaimsPrincipal contributor,
        IQueryHandler<GetMyProposals, IReadOnlyList<IMyProposal>> handler,
        ICatalogTags tagNames,
        CancellationToken ct)
    {
        var result = await handler.Handle(new GetMyProposals(ContributorOf(contributor)), ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        // The names of every tag of the list, in one batch (ADR 0033).
        var transitions = result.Value!.OfType<MyTransitionProposal>().ToList();
        var poses = result.Value!.OfType<MyPoseProposal>().ToList();
        var names = await TagNames.Of(
            tagNames,
            transitions.Select(t => t.Tags)
                .Concat(transitions.SelectMany(t => t.Adjustments.OfType<TransitionTagsAdjustment>().Select(a => a.Proposed)))
                .Concat(poses.Select(p => p.Tags))
                .Concat(poses.SelectMany(p => p.Adjustments.OfType<PoseTagsAdjustment>().Select(a => a.Proposed)))
                .Concat(result.Value!.OfType<MyPoseRevision>().SelectMany(PoseRevisionEndpoints.TagSetsOf)),
            ct);
        return TypedResults.Ok(new MyProposalsResponse([.. result.Value!.Select(p => ToResponse(p, names))]));
    }

    private static MyProposalResponse ToResponse(IMyProposal proposal, TagNames names) => proposal switch
    {
        MyPoseProposal pose => ToResponse(pose, names),
        MyPoseRevision revision => PoseRevisionEndpoints.ToResponse(revision, names),
        MyTransitionProposal transition => TransitionEndpoints.ToResponse(transition, names),
        MyPosePhotoProposalDto photo => PosePhotoProposalEndpoints.ToResponse(photo),
        _ => throw new UnreachableException($"Unknown kind of proposal: {proposal.GetType().Name}."),
    };

    /// <summary>Each adjusted field in its member, with both values; null when nothing was adjusted.</summary>
    internal static PoseAdjustmentsResponse? ToResponse(IReadOnlyList<PoseFieldAdjustment> adjustments, TagNames names) =>
        adjustments.Count == 0
            ? null
            : adjustments.Aggregate(new PoseAdjustmentsResponse(null, null, null, null, null, null), (r, a) => Adjusted(r, a, names));

    private static PoseAdjustmentsResponse Adjusted(PoseAdjustmentsResponse response, PoseFieldAdjustment adjustment, TagNames names) => adjustment switch
    {
        PoseTagsAdjustment tags => response with { Tags = new TagsAdjustmentResponse(names.Of(tags.Proposed), names.Of(tags.Retained)) },
        NameAdjustment name => response with { Name = new(name.Proposed.Value, name.Retained.Value) },
        BaseDifficultyAdjustment difficulty => response with { BaseDifficulty = ToResponse(difficulty.Proposed, difficulty.Retained) },
        FlyerDifficultyAdjustment difficulty => response with { FlyerDifficulty = ToResponse(difficulty.Proposed, difficulty.Retained) },
        CanStartFlowAdjustment flow => response with { CanStartFlow = new(flow.Proposed, flow.Retained) },
        CanEndFlowAdjustment flow => response with { CanEndFlow = new(flow.Proposed, flow.Retained) },
        _ => throw new UnreachableException($"Unknown adjustment: {adjustment.GetType().Name}."),
    };

    private static DifficultyAdjustmentResponse ToResponse(DifficultyLevel proposed, DifficultyLevel retained) =>
        new(DifficultyCodes.From(proposed), DifficultyCodes.From(retained));

    /// <summary>
    /// The endpoint only builds the proposed pose and passes on the contributor: whether the pose is published
    /// directly is decided by the PoseProposal aggregate, from the contributor's current role (ADR 0014).
    /// </summary>
    private static async Task<Results<Created<PoseProposalResponse>, ProblemHttpResult>> ProposePose(
        ProposePoseRequest request,
        ClaimsPrincipal contributor,
        ICommandHandler<ProposePose, PoseProposalDto> handler,
        ICatalogTags tagNames,
        CancellationToken ct)
    {
        var pose = ProposedPose.Create(request.Name, request.BaseDifficulty, request.FlyerDifficulty, request.CanStartFlow, request.CanEndFlow);
        if (pose.IsFailure) return pose.Error!.ToProblem();

        var tags = request.TagIds is null ? null : (IReadOnlyCollection<TagId>)[.. request.TagIds.Select(t => new TagId(t))];
        var result = await handler.Handle(new ProposePose(ContributorOf(contributor), pose.Value!, tags), ct);
        if (result.IsFailure) return result.Error!.ToProblem();

        // No Location header: a proposal cannot be read back yet (ADR 0018).
        var names = await TagNames.Of(tagNames, [result.Value!.Pose.Tags], ct);
        return TypedResults.Created((string?)null, ToResponse(result.Value!, names));
    }

    private static async Task<Results<Ok<ValidationQueueResponse>, ProblemHttpResult>> GetValidationQueue(
        ClaimsPrincipal validator,
        IQueryHandler<GetPendingPoseProposals, IReadOnlyList<PendingProposalDto>> handler,
        ICatalogTags tagNames,
        CancellationToken ct)
    {
        var result = await handler.Handle(new GetPendingPoseProposals(ValidatorOf(validator)), ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        // The names of every tag of the queue, in one batch (ADR 0033).
        var names = await TagNames.Of(
            tagNames,
            result.Value!.OfType<PendingTransitionProposalDto>().Select(t => t.Transition.Tags)
                .Concat(result.Value!.OfType<PendingPoseProposalDto>().Select(p => p.ProposedPose.Tags))
                .Concat(result.Value!.OfType<PendingPoseRevisionDto>().SelectMany(r => r.Changes.OfType<PoseTagsChange>().SelectMany(c => new[] { c.Before, c.After })))
                .Concat(result.Value!.OfType<PendingPoseRevisionDto>().Select(r => r.Current.Tags)),
            ct);
        return TypedResults.Ok(new ValidationQueueResponse([.. result.Value!.Select(p => ToResponse(p, names))]));
    }

    private static async Task<Results<Ok<PendingCountResponse>, ProblemHttpResult>> CountPendingProposals(
        IQueryHandler<CountPendingPoseProposals, int> handler,
        CancellationToken ct)
    {
        var result = await handler.Handle(new CountPendingPoseProposals(), ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        return TypedResults.Ok(new PendingCountResponse(result.Value));
    }

    /// <summary>
    /// The endpoint only builds the adjustments and the note (an absent body, or an absent or null field, keeps the proposed
    /// value): whether the retained pose differs from the proposed pose is decided by the PoseProposal aggregate (ADR 0022).
    /// </summary>
    private static async Task<Results<Ok<AcceptedPoseProposalResponse>, ProblemHttpResult>> AcceptPoseProposal(
        Guid id,
        AcceptPoseProposalRequest? request,
        ClaimsPrincipal validator,
        ICommandHandler<AcceptPoseProposal, DecidedPoseProposalDto> handler,
        CancellationToken ct)
    {
        var adjustments = PoseAdjustments.Create(
            request?.Name, request?.BaseDifficulty, request?.FlyerDifficulty, request?.CanStartFlow, request?.CanEndFlow);
        if (adjustments.IsFailure) return adjustments.Error!.ToProblem();
        var note = AdjustmentNote.Create(request?.Message);
        if (note.IsFailure) return note.Error!.ToProblem();

        var tags = request?.TagIds is null ? null : (IReadOnlyCollection<TagId>)[.. request.TagIds.Select(t => new TagId(t))];
        var result = await handler.Handle(
            new AcceptPoseProposal(new PoseProposalId(id), ValidatorOf(validator), adjustments.Value!, note.Value, tags), ct);
        if (result.IsFailure) return result.Error!.ToProblem();

        var accepted = result.Value!;
        var retained = accepted.Retained!;
        return TypedResults.Ok(new AcceptedPoseProposalResponse(
            accepted.Id.Value,
            ProposalStatusCodes.From(accepted.Status),
            accepted.Adjusted,
            retained.Name.Value,
            DifficultyCodes.From(retained.Difficulty.Base),
            DifficultyCodes.From(retained.Difficulty.Flyer),
            retained.Flow.CanStartFlow,
            retained.Flow.CanEndFlow));
    }

    private static async Task<Results<Ok<RejectedPoseProposalResponse>, ProblemHttpResult>> RejectPoseProposal(
        Guid id,
        RejectPoseProposalRequest request,
        ClaimsPrincipal validator,
        ICommandHandler<RejectPoseProposal, DecidedPoseProposalDto> handler,
        CancellationToken ct)
    {
        var reason = RejectionReason.Create(request.Reason);
        if (reason.IsFailure) return reason.Error!.ToProblem();

        var result = await handler.Handle(new RejectPoseProposal(new PoseProposalId(id), ValidatorOf(validator), reason.Value!), ct);
        if (result.IsFailure) return result.Error!.ToProblem();
        return TypedResults.Ok(new RejectedPoseProposalResponse(result.Value!.Id.Value, ProposalStatusCodes.From(result.Value.Status)));
    }

    internal static ValidatorId ValidatorOf(ClaimsPrincipal principal) => new(AccountIdOf(principal));

    /// <summary>Each kind of proposal with its own shape, told apart by <c>kind</c> (ADR 0027).</summary>
    private static PendingProposalResponse ToResponse(PendingProposalDto proposal, TagNames names) => proposal switch
    {
        PendingPoseProposalDto pose => ToResponse(pose, names),
        PendingPoseRevisionDto revision => PoseRevisionEndpoints.ToResponse(revision, names),
        PendingTransitionProposalDto transition => TransitionEndpoints.ToResponse(transition, names),
        PendingPosePhotoProposalDto photo => PosePhotoProposalEndpoints.ToResponse(photo),
        _ => throw new UnreachableException($"Unknown kind of pending proposal: {proposal.GetType().Name}."),
    };

    private static PendingPoseProposalResponse ToResponse(PendingPoseProposalDto proposal, TagNames names) =>
        new(
            proposal.Id.Value,
            proposal.ProposedPose.Name.Value,
            DifficultyCodes.From(proposal.ProposedPose.Difficulty.Base),
            DifficultyCodes.From(proposal.ProposedPose.Difficulty.Flyer),
            proposal.ProposedPose.Flow.CanStartFlow,
            proposal.ProposedPose.Flow.CanEndFlow,
            new ProposalContributorResponse(proposal.ContributorEmail, proposal.IsYou),
            proposal.SubmittedAt,
            names.Of(proposal.ProposedPose.Tags));

    internal static ContributorId ContributorOf(ClaimsPrincipal principal) => new(AccountIdOf(principal));

    /// <summary>Contributor and validator identifiers carry the value of the account identifier (ADR 0022).</summary>
    private static Guid AccountIdOf(ClaimsPrincipal principal) =>
        Guid.Parse(principal.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static PoseProposalResponse ToResponse(PoseProposalDto proposal, TagNames names) =>
        new(
            proposal.Id.Value,
            ProposalStatusCodes.From(proposal.Status),
            proposal.Pose.Name.Value,
            DifficultyCodes.From(proposal.Pose.Difficulty.Base),
            DifficultyCodes.From(proposal.Pose.Difficulty.Flyer),
            proposal.Pose.Flow.CanStartFlow,
            proposal.Pose.Flow.CanEndFlow,
            names.Of(proposal.Pose.Tags));
}

/// <summary>
/// A pose proposal. Deliberately permissive (strings and nullable booleans): a missing or unknown value is
/// refused with a business code (<c>pose.*</c>) rather than by the JSON deserialiser (ADR 0018).
/// </summary>
public sealed record ProposePoseRequest(string? Name, string? BaseDifficulty, string? FlyerDifficulty, bool? CanStartFlow, bool? CanEndFlow)
{
    /// <summary>The chosen tags, by identifier (story 9a, ADR 0036): absent, null or empty for none.</summary>
    public IReadOnlyList<Guid>? TagIds { get; init; }
}

/// <summary>The received proposal; its name is the normalised name.</summary>
public sealed record PoseProposalResponse(
    Guid Id,
    ProposalStatusCode Status,
    string Name,
    DifficultyCode BaseDifficulty,
    DifficultyCode FlyerDifficulty,
    bool CanStartFlow,
    bool CanEndFlow,
    IReadOnlyList<ProposalTagResponse> Tags);

/// <summary>The validation queue: pending proposals, the oldest first (ADR 0007: lists are wrapped).</summary>
public sealed record ValidationQueueResponse(IReadOnlyList<PendingProposalResponse> Proposals);

/// <summary>
/// A proposal pending validation, of a kind told by <c>kind</c> (ADR 0027): <c>pose-proposal</c>, <c>pose-revision</c>,
/// <c>transition-proposal</c> (story 7, ADR 0030) or <c>pose-photo-proposal</c> (story 11, ADR 0042). A
/// client treats an unknown kind as « site à mettre à jour ».
/// </summary>
[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(PendingPoseProposalResponse), "pose-proposal")]
[JsonDerivedType(typeof(PendingPoseRevisionResponse), "pose-revision")]
[JsonDerivedType(typeof(PendingTransitionProposalResponse), "transition-proposal")]
[JsonDerivedType(typeof(PendingPosePhotoProposalResponse), "pose-photo-proposal")]
public abstract record PendingProposalResponse;

/// <summary>A proposal pending validation: the proposed pose, its contributor and when it was submitted.</summary>
public sealed record PendingPoseProposalResponse(
    Guid Id,
    string Name,
    DifficultyCode BaseDifficulty,
    DifficultyCode FlyerDifficulty,
    bool CanStartFlow,
    bool CanEndFlow,
    ProposalContributorResponse Contributor,
    DateTimeOffset SubmittedAt,
    IReadOnlyList<ProposalTagResponse> Tags) : PendingProposalResponse;

/// <summary>
/// The acceptance of a proposal, with the values the validator adjusts (story 4, step B): each field optional, absent or
/// null keeps the proposed value; "" is a name, refused as empty. Deliberately permissive, like
/// <see cref="ProposePoseRequest"/>: a value off the rules is refused with a business code (<c>pose.*</c>, ADR 0018).
/// <see cref="Message"/> is the optional adjustment note, for the contributor. Properties rather than constructor parameters,
/// so that the OpenAPI document marks every field as optional.
/// </summary>
public sealed record AcceptPoseProposalRequest
{
    public string? Name { get; init; }

    public string? BaseDifficulty { get; init; }

    public string? FlyerDifficulty { get; init; }

    public bool? CanStartFlow { get; init; }

    public bool? CanEndFlow { get; init; }

    public string? Message { get; init; }

    /// <summary>The retained tags, by identifier (story 9a): absent or null keeps the proposed ones; empty removes them.</summary>
    public IReadOnlyList<Guid>? TagIds { get; init; }
}

/// <summary>An accepted proposal: the retained pose, published in the catalog, and whether the validator adjusted it.</summary>
public sealed record AcceptedPoseProposalResponse(
    Guid Id,
    ProposalStatusCode Status,
    bool Adjusted,
    string Name,
    DifficultyCode BaseDifficulty,
    DifficultyCode FlyerDifficulty,
    bool CanStartFlow,
    bool CanEndFlow);

/// <summary>
/// The rejection of a proposal. Deliberately permissive: a missing reason is refused with a business code
/// (<c>contribution.rejection-reason-required</c>) rather than by the JSON deserialiser (ADR 0018).
/// </summary>
public sealed record RejectPoseProposalRequest(string? Reason);

/// <summary>A rejected proposal: nothing is published.</summary>
public sealed record RejectedPoseProposalResponse(Guid Id, ProposalStatusCode Status);

/// <summary>How many proposals are pending validation.</summary>
public sealed record PendingCountResponse(int Count);

/// <summary>The contributor of a proposal: their address (null if the account no longer exists), and whether it is the requester.</summary>
public sealed record ProposalContributorResponse(string? Email, bool IsYou);

/// <summary>Status of a proposal: pending validation, accepted (hence published) or rejected (ADR 0022).</summary>
[JsonConverter(typeof(JsonStringEnumConverter<ProposalStatusCode>))]
public enum ProposalStatusCode
{
    [JsonStringEnumMemberName("pending")] Pending,
    [JsonStringEnumMemberName("accepted")] Accepted,
    [JsonStringEnumMemberName("rejected")] Rejected,
}

public static class ProposalStatusCodes
{
    public static ProposalStatusCode From(ProposalStatus status) => status switch
    {
        ProposalStatus.Pending => ProposalStatusCode.Pending,
        ProposalStatus.Accepted => ProposalStatusCode.Accepted,
        ProposalStatus.Rejected => ProposalStatusCode.Rejected,
        _ => throw new ArgumentOutOfRangeException(nameof(status), status, "Unknown proposal status."),
    };
}

/// <summary>Status of one of their proposals, for its contributor (story 5, ADR 0023).</summary>
[JsonConverter(typeof(JsonStringEnumConverter<MyProposalStatusCode>))]
public enum MyProposalStatusCode
{
    [JsonStringEnumMemberName("pending")] Pending,
    [JsonStringEnumMemberName("accepted")] Accepted,
    [JsonStringEnumMemberName("accepted-with-adjustments")] AcceptedWithAdjustments,
    [JsonStringEnumMemberName("rejected")] Rejected,
    [JsonStringEnumMemberName("published-directly")] PublishedDirectly,
}

public static class MyProposalStatusCodes
{
    public static MyProposalStatusCode From(MyProposalStatus status) => status switch
    {
        MyProposalStatus.Pending => MyProposalStatusCode.Pending,
        MyProposalStatus.Accepted => MyProposalStatusCode.Accepted,
        MyProposalStatus.AcceptedWithAdjustments => MyProposalStatusCode.AcceptedWithAdjustments,
        MyProposalStatus.Rejected => MyProposalStatusCode.Rejected,
        MyProposalStatus.PublishedDirectly => MyProposalStatusCode.PublishedDirectly,
        _ => throw new ArgumentOutOfRangeException(nameof(status), status, "Unknown status of a proposal for its contributor."),
    };
}

/// <summary>« Mes propositions »: pose proposals and revision proposals together, the most recently submitted first (ADR 0027).</summary>
public sealed record MyProposalsResponse(IReadOnlyList<MyProposalResponse> Proposals);

/// <summary>
/// One of their proposals, of a kind told by <c>kind</c> (ADR 0027): <c>pose-proposal</c>, <c>pose-revision</c>,
/// <c>transition-proposal</c> (story 7, ADR 0030) or <c>pose-photo-proposal</c> (story 11, ADR 0042). A client treats
/// an unknown kind as « site à mettre à jour ».
/// </summary>
[JsonPolymorphic(TypeDiscriminatorPropertyName = "kind")]
[JsonDerivedType(typeof(MyPoseProposalResponse), "pose-proposal")]
[JsonDerivedType(typeof(MyPoseRevisionResponse), "pose-revision")]
[JsonDerivedType(typeof(MyTransitionProposalResponse), "transition-proposal")]
[JsonDerivedType(typeof(MyPosePhotoProposalResponse), "pose-photo-proposal")]
public abstract record MyProposalResponse;

/// <summary>
/// One of their proposals, as its contributor sees it: the presented pose (the retained pose once accepted), its status, when
/// it was submitted and decided (never for a direct publication), the adjusted fields, the adjustment note or the rejection
/// reason. Nothing designates the validator who decided (Q12).
/// </summary>
public sealed record MyPoseProposalResponse(
    Guid Id,
    MyProposalStatusCode Status,
    string Name,
    DifficultyCode BaseDifficulty,
    DifficultyCode FlyerDifficulty,
    bool CanStartFlow,
    bool CanEndFlow,
    DateTimeOffset SubmittedAt,
    DateTimeOffset? DecidedAt,
    PoseAdjustmentsResponse? Adjustments,
    string? Message,
    string? Reason,
    IReadOnlyList<ProposalTagResponse> Tags) : MyProposalResponse;

/// <summary>The fields a validator adjusted, each with its proposed and retained values; null when not adjusted.</summary>
public sealed record PoseAdjustmentsResponse(
    NameAdjustmentResponse? Name,
    DifficultyAdjustmentResponse? BaseDifficulty,
    DifficultyAdjustmentResponse? FlyerDifficulty,
    FlowAdjustmentResponse? CanStartFlow,
    FlowAdjustmentResponse? CanEndFlow,
    TagsAdjustmentResponse? Tags);

public sealed record NameAdjustmentResponse(string Proposed, string Retained);

public sealed record DifficultyAdjustmentResponse(DifficultyCode Proposed, DifficultyCode Retained);

public sealed record FlowAdjustmentResponse(bool Proposed, bool Retained);
