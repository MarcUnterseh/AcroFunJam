using AcroFunJam.Domain.Common;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Domain.Tests.Contribution;

/// <summary>
/// A proposal to add a photo to a published pose (story 11, P1 to P18, ADR 0042): submitted by a user, pending until a validator
/// accepts it (possibly adjusting its texts) or rejects it; published directly when proposed by a validator; withdrawn by its
/// contributor while pending.
/// </summary>
public sealed class PosePhotoProposalTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 2, 12, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset Later = Now.AddDays(1);
    private static readonly Contributor Alice = new(new ContributorId(Guid.NewGuid()), IsValidator: false);
    private static readonly Contributor Bruno = new(new ContributorId(Guid.NewGuid()), IsValidator: true);
    private static readonly Validator BrunoDeciding = new(Bruno.Id.AsValidator(), CanDecide: true);
    private static readonly Validator Chloe = new(new ValidatorId(Guid.NewGuid()), CanDecide: false);
    private static readonly PublishedPoseId Bird = new(Guid.NewGuid());
    private static readonly ContributorPhotoActivity Nothing = new(Pending: 0, SentInWindow: 0);

    private static readonly PhotoFile Portrait =
        PhotoFile.Accept(PhotoFormat.Jpeg, PhotoFileSize.Create(3_000_000).Value!, new PhotoDimensions(3000, 4000)).Value!;

    private static ProposedPhoto Proposed(string? altText = "Bird vue de face", string credit = "Lea Martin") =>
        ProposedPhoto.Create(altText, credit).Value!;

    private static RightsConfirmation RightsOf(Contributor contributor) =>
        RightsConfirmation.ForPhoto(true, contributor.Id.AsConfirmingAccount(), Now).Value!;

    private static Result<PosePhotoProposal> Submit(
        Contributor? contributor = null, bool posePublished = true, int posePhotoCount = 0, ContributorPhotoActivity? activity = null)
    {
        contributor ??= Alice;
        return PosePhotoProposal.Submit(
            new PosePhotoProposalId(Guid.NewGuid()), contributor, Bird, posePublished, posePhotoCount, Proposed(), Portrait, RightsOf(contributor),
            activity ?? Nothing, Now);
    }

    private static PosePhotoProposal APending() => Submit().Value!;

    // --- Submitting ---------------------------------------------------------------------------

    [Fact]
    public void Submit_Should_BePending_When_AUserProposesForAPublishedPose()
    {
        var proposal = APending();

        proposal.ShouldSatisfyAllConditions(
            p => p.Status.ShouldBe(ProposalStatus.Pending),
            p => p.Decision.ShouldBeNull(),
            p => p.Contributor.ShouldBe(Alice.Id),
            p => p.Pose.ShouldBe(Bird),
            p => p.Proposed.ShouldBe(Proposed()),
            p => p.SubmittedAt.ShouldBe(Now));
    }

    [Fact]
    public void Submit_Should_Raise_PosePhotoProposed_When_Received()
    {
        var proposal = APending();

        proposal.DomainEvents.ShouldBe([new PosePhotoProposed(proposal.Id, Alice.Id, Bird, Now)]);
    }

    [Fact]
    public void Submit_Should_KeepTheContributorsRightsConfirmation_When_Received()
    {
        APending().Rights.ShouldBe(new RightsConfirmation(Alice.Id.AsConfirmingAccount(), Now));
    }

    [Fact]
    public void Submit_Should_Throw_When_TheRightsWereConfirmedByAnotherAccount()
    {
        Should.Throw<ArgumentException>(() => PosePhotoProposal.Submit(
            new PosePhotoProposalId(Guid.NewGuid()), Alice, Bird, posePublished: true, posePhotoCount: 0, Proposed(), Portrait, RightsOf(Bruno),
            Nothing, Now));
    }

    [Fact]
    public void Submit_Should_KeepTheUprightDimensions_When_Received()
    {
        APending().Dimensions.ShouldBe(new PhotoDimensions(3000, 4000));
    }

    [Fact]
    public void Submit_Should_Fail_With_PoseNotFound_When_PoseIsNotPublished()
    {
        Submit(posePublished: false).Error.ShouldBe(ContributionErrors.PoseNotFound);
    }

    [Fact]
    public void Submit_Should_Fail_With_PosePhotoLimitReached_When_PoseHasFivePhotos()
    {
        Submit(posePhotoCount: 5).Error.ShouldBe(ContributionErrors.PosePhotoLimitReached);
    }

    [Fact]
    public void Submit_Should_BePending_When_PoseHasFourPhotos()
    {
        Submit(posePhotoCount: 4).IsSuccess.ShouldBeTrue();
    }

    [Fact]
    public void Submit_Should_Fail_With_PendingPhotoProposalsLimitReached_When_TenPending()
    {
        Submit(activity: new ContributorPhotoActivity(Pending: 10, SentInWindow: 10)).Error.ShouldBe(ContributionErrors.PendingPhotoProposalsLimitReached);
    }

    [Fact]
    public void Submit_Should_Fail_With_PhotoSendingCeilingReached_When_TwentySentInTheLastHour()
    {
        Submit(activity: new ContributorPhotoActivity(Pending: 8, SentInWindow: 20)).Error.ShouldBe(ContributionErrors.PhotoSendingCeilingReached);
    }

    /// <summary>UX-61: when both apply, the pose with 5 photos is told first.</summary>
    [Fact]
    public void CannotBeSubmitted_Should_TellThePoseIsFullFirst_When_ThePoseIsFullAndTenArePending()
    {
        PosePhotoProposal.CannotBeSubmitted(posePublished: true, posePhotoCount: 5, new ContributorPhotoActivity(10, 10))
            .ShouldBe(ContributionErrors.PosePhotoLimitReached);
        PosePhotoProposal.CannotBeSubmitted(posePublished: true, posePhotoCount: 4, Nothing).ShouldBeNull();
    }

    [Fact]
    public void Submit_Should_BePublishedDirectly_When_ContributorIsAValidator()
    {
        var proposal = Submit(Bruno).Value!;

        proposal.Status.ShouldBe(ProposalStatus.Accepted);
        var acceptance = proposal.Decision.ShouldBeOfType<PosePhotoAcceptance>();
        acceptance.ShouldSatisfyAllConditions(
            a => a.IsDirectPublication.ShouldBeTrue(),
            a => a.By.ShouldBe(Bruno.Id.AsValidator()),
            a => a.At.ShouldBe(Now),
            a => a.Retained.ShouldBe(RetainedPhoto.As(Proposed())),
            a => a.HasAdjustments.ShouldBeFalse(),
            a => a.Note.ShouldBeNull());
        proposal.DomainEvents.ShouldBe(
        [
            new PosePhotoProposed(proposal.Id, Bruno.Id, Bird, Now),
            new PosePhotoProposalAccepted(proposal.Id, Bruno.Id.AsValidator(), HasAdjustments: false, Now),
        ]);
    }

    // --- Accepting ----------------------------------------------------------------------------

    [Fact]
    public void Accept_Should_RetainTheProposedPhoto_When_NoAdjustment()
    {
        var proposal = APending();

        var acceptance = proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Later).Value!;

        acceptance.Retained.ShouldBe(RetainedPhoto.As(Proposed()));
        acceptance.HasAdjustments.ShouldBeFalse();
        acceptance.IsDirectPublication.ShouldBeFalse();
        proposal.Status.ShouldBe(ProposalStatus.Accepted);
    }

    [Fact]
    public void Accept_Should_RecordTheValidatorAndTheDate_When_Accepted()
    {
        var proposal = APending();
        proposal.ClearDomainEvents();

        var acceptance = proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Later).Value!;

        acceptance.By.ShouldBe(BrunoDeciding.Id);
        acceptance.At.ShouldBe(Later);
        proposal.Decision.ShouldBe(acceptance);
        proposal.DomainEvents.ShouldBe([new PosePhotoProposalAccepted(proposal.Id, BrunoDeciding.Id, HasAdjustments: false, Later)]);
    }

    [Fact]
    public void Accept_Should_BeWithAdjustments_When_CreditCorrected()
    {
        var proposal = APending();
        var note = AdjustmentNote.Create("Le crédit prend un accent.").Value;

        var acceptance = proposal.Accept(BrunoDeciding, PhotoAdjustments.Create(null, "Léa Martin").Value!, note, Later).Value!;

        acceptance.HasAdjustments.ShouldBeTrue();
        acceptance.Retained.Credit.Value.ShouldBe("Léa Martin");
        acceptance.Note.ShouldBe(note);
    }

    [Fact]
    public void Accept_Should_BeWithoutAdjustment_When_CorrectionDiffersOnlyBySpaces()
    {
        var acceptance = APending().Accept(BrunoDeciding, PhotoAdjustments.Create(null, "  Lea   Martin ").Value!, note: null, Later).Value!;

        acceptance.HasAdjustments.ShouldBeFalse();
    }

    [Fact]
    public void Accept_Should_Fail_With_AdjustmentNoteWithoutAdjustment_When_NoteWithoutAdjustment()
    {
        var proposal = APending();

        proposal.Accept(BrunoDeciding, PhotoAdjustments.None, AdjustmentNote.Create("Merci !").Value, Later).Error
            .ShouldBe(ContributionErrors.AdjustmentNoteWithoutAdjustment);
        proposal.Status.ShouldBe(ProposalStatus.Pending);
    }

    [Fact]
    public void Accept_Should_Fail_With_ValidatorRequired_When_DeciderCannotDecide()
    {
        APending().Accept(Chloe, PhotoAdjustments.None, note: null, Later).Error.ShouldBe(ContributionErrors.ValidatorRequired);
    }

    [Fact]
    public void Accept_Should_Fail_With_ProposalAlreadyDecided_When_AlreadyDecided()
    {
        var proposal = APending();
        proposal.Reject(BrunoDeciding, RejectionReason.Create("Doublon.").Value!, Later);

        proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Later).Error.ShouldBe(ContributionErrors.ProposalAlreadyDecided);
    }

    // --- Rejecting ----------------------------------------------------------------------------

    [Fact]
    public void Reject_Should_RecordTheReasonAndRaise_PosePhotoProposalRejected_When_ValidatorRejects()
    {
        var proposal = APending();
        proposal.ClearDomainEvents();
        var reason = RejectionReason.Create("Cette photo montre High Bird, pas Bird.").Value!;

        var rejection = proposal.Reject(BrunoDeciding, reason, Later).Value!;

        rejection.ShouldBe(new Rejection(BrunoDeciding.Id, Later, reason));
        proposal.Status.ShouldBe(ProposalStatus.Rejected);
        proposal.DomainEvents.ShouldBe([new PosePhotoProposalRejected(proposal.Id, BrunoDeciding.Id, reason, Later)]);
    }

    [Fact]
    public void Reject_Should_Fail_With_ProposalAlreadyDecided_When_AlreadyAccepted()
    {
        var proposal = APending();
        proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Later);

        proposal.Reject(BrunoDeciding, RejectionReason.Create("Doublon.").Value!, Later).Error.ShouldBe(ContributionErrors.ProposalAlreadyDecided);
    }

    // --- Withdrawing --------------------------------------------------------------------------

    [Fact]
    public void Withdraw_Should_Raise_PosePhotoProposalWithdrawalRecorded_When_ContributorWithdrawsPending()
    {
        var proposal = APending();
        proposal.ClearDomainEvents();

        proposal.Withdraw(Alice.Id, Later).IsSuccess.ShouldBeTrue();

        proposal.DomainEvents.ShouldBe([new PosePhotoProposalWithdrawalRecorded(proposal.Id, Alice.Id, Later)]);
    }

    [Fact]
    public void Withdraw_Should_Fail_With_ProposalNotFound_When_AnotherAccountWithdraws()
    {
        var proposal = APending();
        proposal.ClearDomainEvents();

        proposal.Withdraw(new ContributorId(Guid.NewGuid()), Later).Error.ShouldBe(ContributionErrors.ProposalNotFound);
        proposal.DomainEvents.ShouldBeEmpty();
    }

    [Fact]
    public void Withdraw_Should_Fail_With_ProposalAlreadyDecided_When_Accepted()
    {
        var proposal = APending();
        proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Later);

        proposal.Withdraw(Alice.Id, Later).Error.ShouldBe(ContributionErrors.ProposalAlreadyDecided);
    }

    // --- Who sees the photo (Q318) ------------------------------------------------------------

    [Fact]
    public void IsPhotoVisibleTo_Should_BeTrue_When_ContributorReadsPending()
    {
        APending().IsPhotoVisibleTo(new PhotoViewer(Alice.Id, CanDecide: false)).ShouldBeTrue();
    }

    [Fact]
    public void IsPhotoVisibleTo_Should_BeTrue_When_ValidatorReadsPending()
    {
        APending().IsPhotoVisibleTo(new PhotoViewer(Bruno.Id, CanDecide: true)).ShouldBeTrue();
    }

    [Fact]
    public void IsPhotoVisibleTo_Should_BeFalse_When_AnotherUserReads()
    {
        APending().IsPhotoVisibleTo(new PhotoViewer(new ContributorId(Guid.NewGuid()), CanDecide: false)).ShouldBeFalse();
    }

    [Fact]
    public void IsPhotoVisibleTo_Should_BeFalse_When_Visitor()
    {
        APending().IsPhotoVisibleTo(viewer: null).ShouldBeFalse();
    }

    [Fact]
    public void IsPhotoVisibleTo_Should_BeFalse_When_Rejected()
    {
        var proposal = APending();
        proposal.Reject(BrunoDeciding, RejectionReason.Create("Floue.").Value!, Later);

        proposal.IsPhotoVisibleTo(new PhotoViewer(Alice.Id, CanDecide: false)).ShouldBeFalse();
    }

    [Fact]
    public void IsPhotoVisibleTo_Should_BeFalse_When_Accepted()
    {
        var proposal = APending();
        proposal.Accept(BrunoDeciding, PhotoAdjustments.None, note: null, Later);

        proposal.IsPhotoVisibleTo(new PhotoViewer(Bruno.Id, CanDecide: true)).ShouldBeFalse();
    }

    // --- Rehydrating --------------------------------------------------------------------------

    [Fact]
    public void Rehydrate_Should_RestoreTheProposalWithoutEvent_When_Read()
    {
        var id = new PosePhotoProposalId(Guid.NewGuid());

        var proposal = PosePhotoProposal.Rehydrate(id, Alice.Id, Bird, Proposed(), new PhotoDimensions(1600, 1200), RightsOf(Alice), Now);

        proposal.Status.ShouldBe(ProposalStatus.Pending);
        proposal.DomainEvents.ShouldBeEmpty();
        proposal.WasSubmittedBy(Alice.Id.AsValidator()).ShouldBeTrue();
    }

    [Fact]
    public void Rehydrate_Should_Throw_When_DirectPublicationIsIncoherent()
    {
        var incoherent = PosePhotoAcceptance.Restore(
            Proposed(), RetainedPhoto.As(Proposed("Autre chose")), note: null, Bruno.Id.AsValidator(), Now, isDirectPublication: true).Value!;

        Should.Throw<InvalidOperationException>(() => PosePhotoProposal.Rehydrate(
            new PosePhotoProposalId(Guid.NewGuid()), Bruno.Id, Bird, Proposed(), new PhotoDimensions(1600, 1200), RightsOf(Bruno), Now, incoherent));
    }
}
