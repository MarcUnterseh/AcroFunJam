using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Contribution.ProposePosePhoto;

/// <summary>
/// A contributor proposes a photo of a published pose (story 11, P1): the file as sent, its alternative text, its credit and the
/// confirmation of the rights.
/// </summary>
public sealed record ProposePosePhoto(
    ContributorId Contributor, PublishedPoseId Pose, ReadOnlyMemory<byte> Content, string? AltText, string? Credit, bool RightsConfirmed);

/// <summary>The received photo proposal: its status, its pose under its current name, its texts and its upright dimensions.</summary>
public sealed record PosePhotoProposalDto(
    PosePhotoProposalId Id, ProposalStatus Status, PublishedPoseId Pose, PoseName PoseName, ProposedPhoto Photo, PhotoDimensions Dimensions);
