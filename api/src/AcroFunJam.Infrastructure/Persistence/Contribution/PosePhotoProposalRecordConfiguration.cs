using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AcroFunJam.Infrastructure.Persistence.Contribution;

/// <summary>Mapping of <see cref="PosePhotoProposalRecord"/> to the table contribution.pose_photo_proposals (ADR 0042).</summary>
public sealed class PosePhotoProposalRecordConfiguration : IEntityTypeConfiguration<PosePhotoProposalRecord>
{
    public void Configure(EntityTypeBuilder<PosePhotoProposalRecord> builder)
    {
        ArgumentNullException.ThrowIfNull(builder);

        builder.ToTable("pose_photo_proposals", PoseProposalRecordConfiguration.Schema, table =>
        {
            table.HasCheckConstraint("ck_pose_photo_proposals_alt_text", $"alt_text <> '' AND char_length(alt_text) <= {AltText.MaxLength}");
            table.HasCheckConstraint("ck_pose_photo_proposals_credit", $"credit <> '' AND char_length(credit) <= {PhotoCredit.MaxLength}");
            table.HasCheckConstraint("ck_pose_photo_proposals_dimensions", "width > 0 AND height > 0");
            table.HasCheckConstraint("ck_pose_photo_proposals_status", "status IN ('pending', 'accepted', 'rejected')");
            // A decision is recorded as a whole (ADR 0022): by whom and when, and why when rejected.
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_decision", "(status = 'pending') = (decided_by IS NULL) AND (status = 'pending') = (decided_at IS NULL)");
            table.HasCheckConstraint("ck_pose_photo_proposals_rejection_reason", "(status = 'rejected') = (rejection_reason IS NOT NULL)");
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_rejection_reason_length", $"char_length(rejection_reason) <= {RejectionReason.MaxLength}");
            // An acceptance records its retained photo (its credit at least; the alternative text is optional).
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_retained_photo",
                "(status = 'accepted') = (retained_credit IS NOT NULL) AND (status = 'accepted' OR retained_alt_text IS NULL)");
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_retained_alt_text", $"retained_alt_text <> '' AND char_length(retained_alt_text) <= {AltText.MaxLength}");
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_retained_credit", $"retained_credit <> '' AND char_length(retained_credit) <= {PhotoCredit.MaxLength}");
            table.HasCheckConstraint("ck_pose_photo_proposals_adjustment_note", "adjustment_note IS NULL OR status = 'accepted'");
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_adjustment_note_length", $"char_length(adjustment_note) <= {AdjustmentNote.MaxLength}");
            // A direct publication retains the proposed photo as is, without note, decided by its contributor when submitted (ADR 0023).
            table.HasCheckConstraint(
                "ck_pose_photo_proposals_published_directly",
                "NOT published_directly OR (status = 'accepted' AND decided_by = contributor_id AND decided_at = submitted_at"
                + " AND adjustment_note IS NULL AND (retained_alt_text, retained_credit) IS NOT DISTINCT FROM (alt_text, credit))");
        });
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id").ValueGeneratedNever();
        builder.Property(p => p.ContributorId).HasColumnName("contributor_id");
        builder.Property(p => p.PoseId).HasColumnName("pose_id");
        builder.Property(p => p.AltText).HasColumnName("alt_text");
        builder.Property(p => p.Credit).HasColumnName("credit").IsRequired();
        builder.Property(p => p.Width).HasColumnName("width");
        builder.Property(p => p.Height).HasColumnName("height");
        builder.Property(p => p.RightsConfirmedAt).HasColumnName("rights_confirmed_at");
        // A decision, or a withdrawal, is saved only if the proposal is still pending in storage (ADR 0022).
        builder.Property(p => p.Status).HasColumnName("status").IsRequired().IsConcurrencyToken();
        builder.Property(p => p.SubmittedAt).HasColumnName("submitted_at");
        builder.Property(p => p.DecidedBy).HasColumnName("decided_by");
        builder.Property(p => p.DecidedAt).HasColumnName("decided_at");
        builder.Property(p => p.RejectionReason).HasColumnName("rejection_reason");
        builder.Property(p => p.RetainedAltText).HasColumnName("retained_alt_text");
        builder.Property(p => p.RetainedCredit).HasColumnName("retained_credit");
        builder.Property(p => p.AdjustmentNote).HasColumnName("adjustment_note");
        builder.Property(p => p.PublishedDirectly).HasColumnName("published_directly");

        // « Mes propositions » and the pending count of a contributor (Q317).
        builder.HasIndex(p => new { p.ContributorId, p.Status }).HasDatabaseName("ix_pose_photo_proposals_contributor_id_status");
        // The validation queue.
        builder.HasIndex(p => p.SubmittedAt).HasDatabaseName("ix_pose_photo_proposals_pending_submitted_at").HasFilter("status = 'pending'");
    }
}

/// <summary>Mapping of <see cref="PhotoSendingRecord"/> to the table contribution.photo_sendings (Q327, ADR 0042).</summary>
public sealed class PhotoSendingRecordConfiguration : IEntityTypeConfiguration<PhotoSendingRecord>
{
    public void Configure(EntityTypeBuilder<PhotoSendingRecord> builder)
    {
        ArgumentNullException.ThrowIfNull(builder);

        builder.ToTable("photo_sendings", PoseProposalRecordConfiguration.Schema);
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id").UseIdentityAlwaysColumn();
        builder.Property(p => p.ContributorId).HasColumnName("contributor_id");
        builder.Property(p => p.SentAt).HasColumnName("sent_at");
        builder.HasIndex(p => new { p.ContributorId, p.SentAt }).HasDatabaseName("ix_photo_sendings_contributor_id_sent_at");
        builder.HasIndex(p => p.SentAt).HasDatabaseName("ix_photo_sendings_sent_at"); // the purge
    }
}
