using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.RejectPosePhotoProposal;

/// <summary>A validator rejects a photo proposal, with a reason for its contributor; its file is deleted (story 11, P16, Q319).</summary>
public sealed record RejectPosePhotoProposal(PosePhotoProposalId Proposal, ValidatorId By, RejectionReason Reason);
