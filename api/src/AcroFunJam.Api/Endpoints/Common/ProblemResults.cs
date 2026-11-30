using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.FlowGeneration;
using AcroFunJam.Domain.SharedKernel;
using Microsoft.AspNetCore.Http.HttpResults;

namespace AcroFunJam.Api.Endpoints.Common;

/// <summary>Converts an expected business error into ProblemDetails, its stable code in <c>title</c> (ADR 0007).</summary>
public static class ProblemResults
{
    private static readonly Dictionary<string, int> StatusByCode = new(StringComparer.Ordinal)
    {
        ["identity.account-not-found"] = StatusCodes.Status404NotFound,
        ["identity.last-administrator"] = StatusCodes.Status409Conflict,
        ["identity.concurrent-role-change"] = StatusCodes.Status409Conflict,
        ["identity.unknown-role"] = StatusCodes.Status400BadRequest,
        ["identity.invalid-email"] = StatusCodes.Status400BadRequest,
        // Content of a pose (shared kernel, ADR 0018).
        ["pose.name-required"] = StatusCodes.Status400BadRequest,
        ["pose.name-too-long"] = StatusCodes.Status400BadRequest,
        ["pose.base-difficulty-required"] = StatusCodes.Status400BadRequest,
        ["pose.flyer-difficulty-required"] = StatusCodes.Status400BadRequest,
        ["pose.unknown-difficulty-level"] = StatusCodes.Status400BadRequest,
        ["pose.can-start-flow-required"] = StatusCodes.Status400BadRequest,
        ["pose.can-end-flow-required"] = StatusCodes.Status400BadRequest,
        // Name already taken (ADR 0017, ADR 0018).
        ["contribution.pose-name-already-in-catalog"] = StatusCodes.Status409Conflict,
        ["contribution.pose-name-already-pending"] = StatusCodes.Status409Conflict,
        ["catalog.pose-name-taken"] = StatusCodes.Status409Conflict,
        ["catalog.pose-not-found"] = StatusCodes.Status404NotFound,
        ["contribution.pose-not-found"] = StatusCodes.Status404NotFound,
        ["contribution.pose-revision-already-pending"] = StatusCodes.Status409Conflict,
        ["contribution.pose-changed-since-revision-started"] = StatusCodes.Status409Conflict,
        // Content and poses of a transition (story 7, ADR 0030).
        ["transition.name-without-letter-or-digit"] = StatusCodes.Status400BadRequest,
        ["transition.name-too-long"] = StatusCodes.Status400BadRequest,
        ["transition.description-too-long"] = StatusCodes.Status400BadRequest,
        ["contribution.from-pose-required"] = StatusCodes.Status400BadRequest,
        ["contribution.to-pose-required"] = StatusCodes.Status400BadRequest,
        ["contribution.from-pose-not-found"] = StatusCodes.Status404NotFound,
        ["contribution.to-pose-not-found"] = StatusCodes.Status404NotFound,
        // Place of a transition already taken (ADR 0029).
        ["contribution.transition-name-already-in-catalog"] = StatusCodes.Status409Conflict,
        ["contribution.transition-name-already-pending"] = StatusCodes.Status409Conflict,
        ["contribution.unnamed-transition-already-in-catalog"] = StatusCodes.Status409Conflict,
        ["contribution.unnamed-transition-already-pending"] = StatusCodes.Status409Conflict,
        // Deciding on a proposal (ADR 0022).
        ["contribution.proposal-not-found"] = StatusCodes.Status404NotFound,
        ["contribution.proposal-already-decided"] = StatusCodes.Status409Conflict,
        ["contribution.rejection-reason-required"] = StatusCodes.Status400BadRequest,
        ["contribution.rejection-reason-too-long"] = StatusCodes.Status400BadRequest,
        ["contribution.adjustment-note-too-long"] = StatusCodes.Status400BadRequest,
        ["contribution.revision-message-too-long"] = StatusCodes.Status400BadRequest,
        ["contribution.pose-version-required"] = StatusCodes.Status400BadRequest,
        // A note without adjustment (contribution.adjustment-note-without-adjustment) is a refused business rule: 422.
        // A role revoked between the authorization policy and the use case.
        ["contribution.validator-required"] = StatusCodes.Status403Forbidden,
        // The account was deleted after signing in: the site handles it as an expired session (ADR 0018).
        ["contribution.unknown-contributor"] = StatusCodes.Status401Unauthorized,
        ["contribution.unknown-validator"] = StatusCodes.Status401Unauthorized,
        ["identity.account-deleted"] = StatusCodes.Status401Unauthorized,
        // The list of tags (story 8, ADR 0034).
        ["tag.name-required"] = StatusCodes.Status400BadRequest,
        ["tag.name-without-letter-or-digit"] = StatusCodes.Status400BadRequest,
        ["tag.name-too-long"] = StatusCodes.Status400BadRequest,
        ["tag.description-required"] = StatusCodes.Status400BadRequest,
        ["tag.description-too-long"] = StatusCodes.Status400BadRequest,
        ["catalog.tag-not-found"] = StatusCodes.Status404NotFound,
        ["catalog.tag-name-taken"] = StatusCodes.Status409Conflict,
        ["catalog.tag-implied"] = StatusCodes.Status409Conflict,
        ["catalog.tag-carried"] = StatusCodes.Status409Conflict,
        ["catalog.transition-not-found"] = StatusCodes.Status404NotFound,
        // A tag chosen for a transition that is not in the list (any longer): the site names it (ADR 0034).
        ["catalog.tag-not-in-list"] = StatusCodes.Status409Conflict,
        ["contribution.tag-not-in-list"] = StatusCodes.Status409Conflict,
        // Story 9a (ADR 0035): what a tag applies to.
        ["tag.scope-required"] = StatusCodes.Status400BadRequest,
        ["tag.unknown-scope"] = StatusCodes.Status400BadRequest,
        ["catalog.tag-not-applicable"] = StatusCodes.Status409Conflict,
        ["contribution.tag-not-applicable"] = StatusCodes.Status409Conflict,
        ["catalog.tag-scope-exceeds-implied"] = StatusCodes.Status409Conflict,
        ["catalog.tag-scope-needed-by-impliers"] = StatusCodes.Status409Conflict,
        ["catalog.pose-revision-pending"] = StatusCodes.Status409Conflict,
        // Story 9 (ADR 0037): the criteria of a generation; « too restrictive » and « catalog insufficient » are business rules (422).
        ["flow-generation.length-required"] = StatusCodes.Status400BadRequest,
        ["flow-generation.length-out-of-range"] = StatusCodes.Status400BadRequest,
        ["flow-generation.base-difficulty-ceiling-required"] = StatusCodes.Status400BadRequest,
        ["flow-generation.flyer-difficulty-ceiling-required"] = StatusCodes.Status400BadRequest,
        ["flow-generation.tag-not-in-list"] = StatusCodes.Status409Conflict,
        // Story 10 (ADR 0039): the photos of the poses.
        ["photo.file-required"] = StatusCodes.Status400BadRequest,
        ["photo.format-not-accepted"] = StatusCodes.Status400BadRequest,
        ["photo.too-large"] = StatusCodes.Status413PayloadTooLarge,
        ["photo.too-small"] = StatusCodes.Status400BadRequest,
        ["photo.unreadable"] = StatusCodes.Status400BadRequest,
        ["photo.alt-text-too-long"] = StatusCodes.Status400BadRequest,
        ["photo.credit-required"] = StatusCodes.Status400BadRequest,
        ["photo.credit-too-long"] = StatusCodes.Status400BadRequest,
        ["photo.credit-not-an-author"] = StatusCodes.Status400BadRequest,
        ["photo.rights-confirmation-required"] = StatusCodes.Status400BadRequest,
        ["catalog.photo-not-found"] = StatusCodes.Status404NotFound,
        ["catalog.photo-limit-reached"] = StatusCodes.Status409Conflict,
        // Story 11 (ADR 0042): the photo proposals.
        ["contribution.pose-photo-limit-reached"] = StatusCodes.Status409Conflict,
        ["contribution.pending-photo-proposals-limit-reached"] = StatusCodes.Status409Conflict,
        ["contribution.photo-sending-ceiling-reached"] = StatusCodes.Status429TooManyRequests,
        ["contribution.proposed-photo-missing"] = StatusCodes.Status409Conflict,
        // Story 12 (ADR 0041): the videos of the transitions.
        ["video.file-required"] = StatusCodes.Status400BadRequest,
        ["video.format-not-accepted"] = StatusCodes.Status400BadRequest,
        ["video.too-large"] = StatusCodes.Status413PayloadTooLarge,
        ["video.too-long"] = StatusCodes.Status400BadRequest,
        ["video.too-short"] = StatusCodes.Status400BadRequest,
        ["video.too-small"] = StatusCodes.Status400BadRequest,
        ["video.unreadable"] = StatusCodes.Status400BadRequest,
        ["video.caption-required"] = StatusCodes.Status400BadRequest,
        ["video.caption-too-long"] = StatusCodes.Status400BadRequest,
        ["video.credit-required"] = StatusCodes.Status400BadRequest,
        ["video.credit-too-long"] = StatusCodes.Status400BadRequest,
        ["video.credit-not-an-author"] = StatusCodes.Status400BadRequest,
        ["video.description-too-long"] = StatusCodes.Status400BadRequest,
        ["video.rights-confirmation-required"] = StatusCodes.Status400BadRequest,
        ["catalog.video-not-found"] = StatusCodes.Status404NotFound,
        ["catalog.video-limit-reached"] = StatusCodes.Status409Conflict,
        // Story 15 (ADR 0043): the repertoire; a pending or unknown element is not found (declaration only).
        ["repertoire.unknown-practice-role"] = StatusCodes.Status400BadRequest,
        ["repertoire.pose-not-found"] = StatusCodes.Status404NotFound,
        ["repertoire.transition-not-found"] = StatusCodes.Status404NotFound,
    };

    /// <summary>
    /// The status of the listed codes; otherwise 422 (a business rule refused the request). An error that says more (ADR 0033)
    /// gives its details in extensions.
    /// </summary>
    public static ProblemHttpResult ToProblem(this Error error)
    {
        ArgumentNullException.ThrowIfNull(error);
        var status = StatusByCode.GetValueOrDefault(error.Code, StatusCodes.Status422UnprocessableEntity);
        return TypedResults.Problem(detail: error.Message, title: error.Code, statusCode: status, extensions: ExtensionsOf(error));
    }

    /// <summary>A transition carrying a tag, as the refusal of its removal lists it (ADR 0034).</summary>
    private static object Carrier(CarryingTransition carrier) => new
    {
        id = carrier.Id,
        fromPose = new { id = carrier.FromPose.Value, name = carrier.FromPoseName.Value },
        toPose = new { id = carrier.ToPose.Value, name = carrier.ToPoseName.Value },
        name = carrier.Name?.Value,
    };

    private static Dictionary<string, object?>? ExtensionsOf(Error error) => error switch
    {
        // Story 12 (ADR 0041): the seconds, truncated, for the message of the site.
        VideoTooLongError tooLong => new() { ["durationSeconds"] = tooLong.DurationSeconds },
        TagNotInListError notInList => new() { ["tagIds"] = notInList.Tags.Ids.Select(t => t.Value).ToList() },
        TagsNotInListError notInList => new() { ["tagIds"] = notInList.Tags.Ids.Select(t => t.Value).ToList() },
        ProposedTagsNotInListError notInList => new() { ["tagIds"] = notInList.Tags.Ids.Select(t => t.Value).ToList() },
        TagNotApplicableError notApplicable => new() { ["tagIds"] = notApplicable.Tags.Ids.Select(t => t.Value).ToList() },
        ProposedTagsNotApplicableError notApplicable => new() { ["tagIds"] = notApplicable.Tags.Ids.Select(t => t.Value).ToList() },
        TagCarriedError carried => new()
        {
            ["poses"] = carried.Carriers.Poses.Select(p => new { id = p.Id.Value, name = p.Name.Value }).ToList(),
            ["transitions"] = carried.Carriers.Transitions.Select(Carrier).ToList(),
            ["pendingProposals"] = carried.Carriers.PendingProposals.Select(Carrier).ToList(),
            // Story 9a: the pending proposals about a pose (new poses and revisions), apart, so the transitions keep their shape.
            ["pendingPoses"] = carried.Carriers.PendingPoses.Select(p => new
            {
                id = p.Id,
                kind = p.Kind == PendingPoseKind.Proposal ? "pose-proposal" : "pose-revision",
                name = p.Name.Value,
            }).ToList(),
        },
        _ => null,
    };

    /// <summary>The same problem, with details in extensions (e.g. the tags implying a tag, ADR 0034).</summary>
    public static ProblemHttpResult ToProblem(this Error error, IDictionary<string, object?> extensions)
    {
        ArgumentNullException.ThrowIfNull(error);
        var status = StatusByCode.GetValueOrDefault(error.Code, StatusCodes.Status422UnprocessableEntity);
        return TypedResults.Problem(detail: error.Message, title: error.Code, statusCode: status, extensions: extensions);
    }
}
