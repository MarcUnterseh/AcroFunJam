using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Contribution;

/// <summary>
/// A validator accepted a photo proposal: its retained photo is published on the page of the pose (story 11, P13, ADR 0042), on the
/// model of <see cref="TransitionAcceptance"/>. With adjustments when the retained texts differ from the proposed ones; an adjustment
/// note may then accompany it.
/// </summary>
public sealed record PosePhotoAcceptance : ProposalDecision
{
    public RetainedPhoto Retained { get; }

    public AdjustmentNote? Note { get; }

    public bool HasAdjustments { get; }

    /// <summary>The proposal of a validator, accepted at once by themselves when submitted (P3, ADR 0023).</summary>
    public bool IsDirectPublication { get; private init; }

    private PosePhotoAcceptance(ValidatorId by, DateTimeOffset at, RetainedPhoto retained, AdjustmentNote? note, bool hasAdjustments)
        : base(by, at)
    {
        Retained = retained;
        Note = note;
        HasAdjustments = hasAdjustments;
    }

    /// <summary>The acceptance of a proposed photo: with adjustments when the retained photo differs from it.</summary>
    public static Result<PosePhotoAcceptance> Of(ProposedPhoto proposed, RetainedPhoto retained, AdjustmentNote? note, ValidatorId by, DateTimeOffset at)
    {
        ArgumentNullException.ThrowIfNull(retained);
        var hasAdjustments = retained.IsAdjustedFrom(proposed);
        if (DecisionRules.NoteRefusal(note, hasAdjustments) is { } refusal) return refusal;
        return Result<PosePhotoAcceptance>.Success(new PosePhotoAcceptance(by, at, retained, note, hasAdjustments));
    }

    /// <summary>An acceptance read back from storage; the coherence of a direct publication is checked by <see cref="PosePhotoProposal.Rehydrate"/>.</summary>
    public static Result<PosePhotoAcceptance> Restore(
        ProposedPhoto proposed, RetainedPhoto retained, AdjustmentNote? note, ValidatorId by, DateTimeOffset at, bool isDirectPublication)
    {
        var acceptance = Of(proposed, retained, note, by, at);
        return acceptance.IsFailure
            ? acceptance
            : Result<PosePhotoAcceptance>.Success(acceptance.Value! with { IsDirectPublication = isDirectPublication });
    }

    /// <summary>The direct publication of a proposed photo: retained as proposed, without note, decided by its contributor when submitted.</summary>
    public static PosePhotoAcceptance DirectPublication(ProposedPhoto proposed, ContributorId contributor, DateTimeOffset at) =>
        new(contributor.AsValidator(), at, RetainedPhoto.As(proposed), note: null, hasAdjustments: false) { IsDirectPublication = true };
}
