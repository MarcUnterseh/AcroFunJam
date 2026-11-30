using AcroFunJam.Specs.Support.Identity;
using Npgsql;

namespace AcroFunJam.Specs.Support.Contribution;

/// <summary>
/// Test reading of contribution.pose_photo_proposals (story 11, ADR 0042): the state of a photo proposal and its decision as stored,
/// including what the HTTP contract deliberately does not expose (the validator who decided, the confirmation of the rights).
/// </summary>
public static class PosePhotoProposalsInDatabase
{
    public static async Task<RecordedPhotoProposal> Of(Guid proposal)
    {
        await using var connection = new NpgsqlConnection(IntegrationDatabase.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(
            """
            select p.status, c."Email", p.rights_confirmed_at, v."Email", p.decided_at, p.rejection_reason,
                   p.alt_text, p.credit, p.retained_alt_text, p.retained_credit, p.adjustment_note
            from contribution.pose_photo_proposals p
            left join identity.users c on c."Id" = p.contributor_id
            left join identity.users v on v."Id" = p.decided_by
            where p.id = @id
            """,
            connection);
        command.Parameters.AddWithValue("id", proposal);

        await using var reader = await command.ExecuteReaderAsync();
        (await reader.ReadAsync()).ShouldBeTrue($"Aucune proposition de photo {proposal}.");
        string? Text(int i) => reader.IsDBNull(i) ? null : reader.GetString(i);
        DateTimeOffset? Moment(int i) => reader.IsDBNull(i) ? null : reader.GetFieldValue<DateTimeOffset>(i);
        return new RecordedPhotoProposal(
            reader.GetString(0), Text(1), Moment(2)!.Value, Text(3), Moment(4), Text(5), Text(6), Text(7)!, Text(8), Text(9), Text(10));
    }

    /// <summary>The confirmation of the rights kept with the published photo of this alternative text: the address of its account and when.</summary>
    public static async Task<(string? ConfirmedBy, DateTimeOffset ConfirmedAt)> RightsOfPublishedPhoto(string altText)
    {
        await using var connection = new NpgsqlConnection(IntegrationDatabase.ConnectionString);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(
            """
            select u."Email", p.rights_confirmed_at
            from catalog.photos p
            left join identity.users u on u."Id" = p.rights_confirmed_by
            where p.alt_text = @altText
            """,
            connection);
        command.Parameters.AddWithValue("altText", altText);

        await using var reader = await command.ExecuteReaderAsync();
        (await reader.ReadAsync()).ShouldBeTrue($"Aucune photo publiée « {altText} ».");
        return (reader.IsDBNull(0) ? null : reader.GetString(0), reader.GetFieldValue<DateTimeOffset>(1));
    }
}

/// <summary>A photo proposal as stored: its status, its contributor, its confirmation of the rights, its decision, its texts proposed and retained.</summary>
public sealed record RecordedPhotoProposal(
    string Status,
    string? ContributorEmail,
    DateTimeOffset RightsConfirmedAt,
    string? DecidedBy,
    DateTimeOffset? DecidedAt,
    string? RejectionReason,
    string? AltText,
    string Credit,
    string? RetainedAltText,
    string? RetainedCredit,
    string? AdjustmentNote);
