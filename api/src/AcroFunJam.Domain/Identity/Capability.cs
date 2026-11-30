namespace AcroFunJam.Domain.Identity;

/// <summary>What a role allows its holder to do (checked by the Api through policies, ADR 0008).</summary>
public enum Capability
{
    Propose,

    /// <summary>Keep one's repertoire: declare and withdraw masteries, consult them (story 15, ADR 0043).</summary>
    KeepRepertoire,
    ValidateProposals,
    ManageTags,
    ManagePhotos,
    ManageVideos,
    ManageRoles,
}
