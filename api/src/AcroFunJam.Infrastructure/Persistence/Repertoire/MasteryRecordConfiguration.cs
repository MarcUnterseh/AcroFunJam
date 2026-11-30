using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AcroFunJam.Infrastructure.Persistence.Repertoire;

/// <summary>
/// Mapping of <see cref="MasteryRecord"/> to the table repertoire.masteries (ADR 0043). The foreign key to identity.users, in cascade
/// (Q348), is created in SQL by the migration: the Repertoire references no type of Identity. No foreign key to the catalog.
/// </summary>
public sealed class MasteryRecordConfiguration : IEntityTypeConfiguration<MasteryRecord>
{
    public void Configure(EntityTypeBuilder<MasteryRecord> builder)
    {
        ArgumentNullException.ThrowIfNull(builder);

        builder.ToTable("masteries", "repertoire", table =>
        {
            // A mastery is never stored without role (M3): safety net of the aggregate.
            table.HasCheckConstraint("ck_masteries_at_least_one_role", "base_declared_at IS NOT NULL OR flyer_declared_at IS NOT NULL");
            table.HasCheckConstraint("ck_masteries_item_kind", "item_kind IN ('pose', 'transition')");
        });
        builder.HasKey(m => new { m.PractitionerId, m.ItemKind, m.ItemId }).HasName("pk_masteries");
        builder.Property(m => m.PractitionerId).HasColumnName("practitioner_id");
        builder.Property(m => m.ItemKind).HasColumnName("item_kind").IsRequired();
        builder.Property(m => m.ItemId).HasColumnName("item_id");
        builder.Property(m => m.BaseDeclaredAt).HasColumnName("base_declared_at");
        builder.Property(m => m.FlyerDeclaredAt).HasColumnName("flyer_declared_at");
    }
}
