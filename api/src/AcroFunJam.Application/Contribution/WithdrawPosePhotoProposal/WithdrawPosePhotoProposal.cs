using AcroFunJam.Domain.Contribution;

namespace AcroFunJam.Application.Contribution.WithdrawPosePhotoProposal;

/// <summary>A contributor withdraws their pending photo proposal: it is deleted, its file too (story 11, P18, Q321).</summary>
public sealed record WithdrawPosePhotoProposal(PosePhotoProposalId Proposal, ContributorId By);
