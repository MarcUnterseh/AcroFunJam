using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AcroFunJam.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddRepertoireMasteries : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "repertoire");

            migrationBuilder.CreateTable(
                name: "masteries",
                schema: "repertoire",
                columns: table => new
                {
                    practitioner_id = table.Column<Guid>(type: "uuid", nullable: false),
                    item_kind = table.Column<string>(type: "text", nullable: false),
                    item_id = table.Column<Guid>(type: "uuid", nullable: false),
                    base_declared_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    flyer_declared_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_masteries", x => new { x.practitioner_id, x.item_kind, x.item_id });
                    table.CheckConstraint("ck_masteries_at_least_one_role", "base_declared_at IS NOT NULL OR flyer_declared_at IS NOT NULL");
                    table.CheckConstraint("ck_masteries_item_kind", "item_kind IN ('pose', 'transition')");
                });

            // The repertoire goes with the account (Q348, ADR 0043): a foreign key in cascade to identity.users, created here so that
            // the configuration of the Repertoire references no type of Identity.
            migrationBuilder.Sql(
                """
                ALTER TABLE repertoire.masteries
                    ADD CONSTRAINT fk_masteries_identity_users FOREIGN KEY (practitioner_id)
                    REFERENCES identity.users ("Id") ON DELETE CASCADE;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "masteries",
                schema: "repertoire");

            migrationBuilder.DropSchema(
                name: "repertoire");
        }
    }
}
