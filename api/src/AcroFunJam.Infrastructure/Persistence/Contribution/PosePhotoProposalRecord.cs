namespace AcroFunJam.Infrastructure.Persistence.Contribution;

/// <summary>
/// Persistence shape of a photo proposal (table contribution.pose_photo_proposals, story 11, ADR 0042): the pose, the texts of the
/// photo and its upright dimensions, when the contributor confirmed the rights, and, once decided, the decision and the texts retained.
/// The sizes of the photo are stored apart (<c>proposals/{id}/</c>). A withdrawn proposal is deleted.
/// </summary>
public sealed class PosePhotoProposalRecord
{
    public Guid Id { get; set; }

    /// <summary>Account identifier, without a foreign key towards the identity schema (modules stay decoupled).</summary>
    public Guid ContributorId { get; set; }

    /// <summary>The pose of the catalog, without a foreign key towards the catalog schema (ADR 0016).</summary>
    public Guid PoseId { get; set; }

    public string? AltText { get; set; }

    public required string Credit { get; set; }

    public int Width { get; set; }

    public int Height { get; set; }

    /// <summary>The contributor confirmed the rights (Q320): the account is the contributor's, the date is kept.</summary>
    public DateTimeOffset RightsConfirmedAt { get; set; }

    public required string Status { get; set; }

    public DateTimeOffset SubmittedAt { get; set; }

    public Guid? DecidedBy { get; set; }

    public DateTimeOffset? DecidedAt { get; set; }

    public string? RejectionReason { get; set; }

    public string? RetainedAltText { get; set; }

    public string? RetainedCredit { get; set; }

    public string? AdjustmentNote { get; set; }

    /// <summary>The acceptance is a direct publication (ADR 0023): recorded when it happens, never deduced.</summary>
    public bool PublishedDirectly { get; set; }
}

/// <summary>
/// Persistence shape of a sending of a photo (table contribution.photo_sendings, story 11, Q327, ADR 0042): who sent one and when; kept
/// even when the proposal is withdrawn, purged once past the window of the ceiling.
/// </summary>
public sealed class PhotoSendingRecord
{
    public long Id { get; set; }

    public Guid ContributorId { get; set; }

    public DateTimeOffset SentAt { get; set; }
}
