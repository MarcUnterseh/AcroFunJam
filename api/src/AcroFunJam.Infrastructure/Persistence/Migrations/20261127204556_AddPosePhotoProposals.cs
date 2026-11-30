using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace AcroFunJam.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPosePhotoProposals : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "source_proposal_id",
                schema: "catalog",
                table: "photos",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "photo_sendings",
                schema: "contribution",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    contributor_id = table.Column<Guid>(type: "uuid", nullable: false),
                    sent_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_photo_sendings", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "pose_photo_proposals",
                schema: "contribution",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    contributor_id = table.Column<Guid>(type: "uuid", nullable: false),
                    pose_id = table.Column<Guid>(type: "uuid", nullable: false),
                    alt_text = table.Column<string>(type: "text", nullable: true),
                    credit = table.Column<string>(type: "text", nullable: false),
                    width = table.Column<int>(type: "integer", nullable: false),
                    height = table.Column<int>(type: "integer", nullable: false),
                    rights_confirmed_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    submitted_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    decided_by = table.Column<Guid>(type: "uuid", nullable: true),
                    decided_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    rejection_reason = table.Column<string>(type: "text", nullable: true),
                    retained_alt_text = table.Column<string>(type: "text", nullable: true),
                    retained_credit = table.Column<string>(type: "text", nullable: true),
                    adjustment_note = table.Column<string>(type: "text", nullable: true),
                    published_directly = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pose_photo_proposals", x => x.id);
                    table.CheckConstraint("ck_pose_photo_proposals_adjustment_note", "adjustment_note IS NULL OR status = 'accepted'");
                    table.CheckConstraint("ck_pose_photo_proposals_adjustment_note_length", "char_length(adjustment_note) <= 500");
                    table.CheckConstraint("ck_pose_photo_proposals_alt_text", "alt_text <> '' AND char_length(alt_text) <= 200");
                    table.CheckConstraint("ck_pose_photo_proposals_credit", "credit <> '' AND char_length(credit) <= 100");
                    table.CheckConstraint("ck_pose_photo_proposals_decision", "(status = 'pending') = (decided_by IS NULL) AND (status = 'pending') = (decided_at IS NULL)");
                    table.CheckConstraint("ck_pose_photo_proposals_dimensions", "width > 0 AND height > 0");
                    table.CheckConstraint("ck_pose_photo_proposals_published_directly", "NOT published_directly OR (status = 'accepted' AND decided_by = contributor_id AND decided_at = submitted_at AND adjustment_note IS NULL AND (retained_alt_text, retained_credit) IS NOT DISTINCT FROM (alt_text, credit))");
                    table.CheckConstraint("ck_pose_photo_proposals_rejection_reason", "(status = 'rejected') = (rejection_reason IS NOT NULL)");
                    table.CheckConstraint("ck_pose_photo_proposals_rejection_reason_length", "char_length(rejection_reason) <= 500");
                    table.CheckConstraint("ck_pose_photo_proposals_retained_alt_text", "retained_alt_text <> '' AND char_length(retained_alt_text) <= 200");
                    table.CheckConstraint("ck_pose_photo_proposals_retained_credit", "retained_credit <> '' AND char_length(retained_credit) <= 100");
                    table.CheckConstraint("ck_pose_photo_proposals_retained_photo", "(status = 'accepted') = (retained_credit IS NOT NULL) AND (status = 'accepted' OR retained_alt_text IS NULL)");
                    table.CheckConstraint("ck_pose_photo_proposals_status", "status IN ('pending', 'accepted', 'rejected')");
                });

            migrationBuilder.CreateIndex(
                name: "ix_photos_source_proposal_id",
                schema: "catalog",
                table: "photos",
                column: "source_proposal_id",
                unique: true,
                filter: "source_proposal_id IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ix_photo_sendings_contributor_id_sent_at",
                schema: "contribution",
                table: "photo_sendings",
                columns: new[] { "contributor_id", "sent_at" });

            migrationBuilder.CreateIndex(
                name: "ix_photo_sendings_sent_at",
                schema: "contribution",
                table: "photo_sendings",
                column: "sent_at");

            migrationBuilder.CreateIndex(
                name: "ix_pose_photo_proposals_contributor_id_status",
                schema: "contribution",
                table: "pose_photo_proposals",
                columns: new[] { "contributor_id", "status" });

            migrationBuilder.CreateIndex(
                name: "ix_pose_photo_proposals_pending_submitted_at",
                schema: "contribution",
                table: "pose_photo_proposals",
                column: "submitted_at",
                filter: "status = 'pending'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "photo_sendings",
                schema: "contribution");

            migrationBuilder.DropTable(
                name: "pose_photo_proposals",
                schema: "contribution");

            migrationBuilder.DropIndex(
                name: "ix_photos_source_proposal_id",
                schema: "catalog",
                table: "photos");

            migrationBuilder.DropColumn(
                name: "source_proposal_id",
                schema: "catalog",
                table: "photos");
        }
    }
}
