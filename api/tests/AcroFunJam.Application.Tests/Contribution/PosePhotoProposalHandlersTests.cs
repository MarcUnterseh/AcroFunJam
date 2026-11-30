using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Contribution.AcceptPosePhotoProposal;
using AcroFunJam.Application.Contribution.CountMyPendingPhotoProposals;
using AcroFunJam.Application.Contribution.GetProposedPhotoRendition;
using AcroFunJam.Application.Contribution.ProposePosePhoto;
using AcroFunJam.Application.Contribution.RejectPosePhotoProposal;
using AcroFunJam.Application.Contribution.WithdrawPosePhotoProposal;
using AcroFunJam.Application.Photos;
using AcroFunJam.Application.Tests.Catalog;
using AcroFunJam.Application.Tests.Common;
using AcroFunJam.Application.Tests.Identity;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Domain.SharedKernel;

namespace AcroFunJam.Application.Tests.Contribution;

/// <summary>
/// The use cases of a photo proposal (story 11, ADR 0042): proposing (the file processed outside the reservation, stored under the
/// proposal or published directly), the pending count, accepting, rejecting, withdrawing, and reading the photo of a pending proposal.
/// </summary>
public sealed class PosePhotoProposalHandlersTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 2, 14, 45, 0, TimeSpan.Zero);
    private static readonly Contributor Alice = new(new ContributorId(Guid.NewGuid()), IsValidator: false);
    private static readonly Contributor Bruno = new(new ContributorId(Guid.NewGuid()), IsValidator: true);
    private static readonly Validator BrunoDeciding = new(Bruno.Id.AsValidator(), CanDecide: true);
    private static readonly Validator AliceDeciding = new(Alice.Id.AsValidator(), CanDecide: false);
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private readonly PublishedPose _bird = APublishedPoseNamed.Of("Bird");
    private readonly FakePhotoProposalReservation _reservation = new();
    private readonly FakePosePhotoProposalRepository _proposals;
    private readonly FakePhotoSendingLog _sendings = new();
    private readonly FakeProposedPhotoStorage _storage;
    private readonly FakeCatalogPhotos _catalogPhotos = new();
    private readonly FakePhotoProcessor _processor = new();
    private readonly FakeUnitOfWork _unitOfWork = new();
    private readonly FakeCatalogPoses _catalogPoses;

    public PosePhotoProposalHandlersTests()
    {
        _proposals = new FakePosePhotoProposalRepository { Reservation = _reservation };
        _storage = new FakeProposedPhotoStorage { Reservation = _reservation };
        _catalogPoses = new FakeCatalogPoses(_bird);
    }

    private ProposePosePhotoHandler Proposing(FakeCatalogPublisher? publisher = null, FakeUnitOfWork? unitOfWork = null) => new(
        new FakeContributors(Alice, Bruno), _catalogPoses, _catalogPhotos, _proposals, _sendings, _reservation, _processor, _storage,
        publisher ?? new FakeCatalogPublisher { PhotoReservation = _reservation }, unitOfWork ?? _unitOfWork, new FixedTimeProvider(Now));

    private ProposePosePhoto AProposal(
        Contributor? by = null, string? altText = "Bird vue de face", string? credit = "Léa Martin", bool rights = true, int bytes = 2_000_000,
        PublishedPoseId? pose = null) =>
        new((by ?? Alice).Id, pose ?? _bird.Id, new byte[bytes], altText, credit, rights);

    private async Task<PosePhotoProposal> APendingProposal()
    {
        var proposed = await Proposing().Handle(AProposal(), Ct);
        return _proposals.Added.Single(p => p.Id == proposed.Value!.Id);
    }

    // --- Proposing ----------------------------------------------------------------------------

    [Fact]
    public async Task Handle_Should_Fail_With_UnknownContributor_When_AccountDeleted()
    {
        var proposed = await Proposing().Handle(AProposal(new Contributor(new ContributorId(Guid.NewGuid()), IsValidator: false)), Ct);

        proposed.Error.ShouldBe(ContributionErrors.UnknownContributor);
        _processor.Probes.ShouldBe(0);
    }

    [Theory]
    [InlineData(null, true, 2_000_000, "photo.credit-required")]
    [InlineData("Léa Martin", false, 2_000_000, "photo.rights-confirmation-required")]
    [InlineData("Léa Martin", true, 11 * 1024 * 1024, "photo.too-large")]
    public async Task Handle_Should_Fail_With_PhotoContentError_BeforeProcessing_When_CreditMissingOrRightsNotConfirmedOrOver10Mo(
        string? credit, bool rights, int bytes, string code)
    {
        var proposed = await Proposing().Handle(AProposal(credit: credit, rights: rights, bytes: bytes), Ct);

        proposed.Error!.Code.ShouldBe(code);
        _processor.Probes.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_Fail_With_PoseNotFound_When_PoseIsNotPublished()
    {
        var proposed = await Proposing().Handle(AProposal(pose: new PublishedPoseId(Guid.NewGuid())), Ct);

        proposed.Error.ShouldBe(ContributionErrors.PoseNotFound);
        _processor.Probes.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_Fail_BeforeProcessing_When_PoseFull()
    {
        _catalogPhotos.Counts[_bird.Id] = 5;

        (await Proposing().Handle(AProposal(), Ct)).Error.ShouldBe(ContributionErrors.PosePhotoLimitReached);
        _processor.Probes.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_Fail_BeforeProcessing_When_TenPending()
    {
        _proposals.MorePending = 10;

        (await Proposing().Handle(AProposal(), Ct)).Error.ShouldBe(ContributionErrors.PendingPhotoProposalsLimitReached);
        _processor.Probes.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_Fail_BeforeProcessing_When_CeilingReached()
    {
        for (var n = 0; n < 20; n++) _sendings.Sendings.Add((Alice.Id, Now.AddMinutes(-45 + n)));

        (await Proposing().Handle(AProposal(), Ct)).Error.ShouldBe(ContributionErrors.PhotoSendingCeilingReached);
        _processor.Probes.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_CountOnlyTheSendingsOfTheLastHour_When_OlderSendingsExist()
    {
        for (var n = 0; n < 20; n++) _sendings.Sendings.Add((Alice.Id, Now.AddMinutes(-90 + n)));

        (await Proposing().Handle(AProposal(), Ct)).IsSuccess.ShouldBeTrue();
    }

    [Fact]
    public async Task Handle_Should_Fail_With_TooSmall_When_ProbeFindsAShortSideUnder800()
    {
        _processor.Probe = new PhotoProbe(PhotoFormat.Jpeg, new PhotoDimensions(1200, 799));

        (await Proposing().Handle(AProposal(), Ct)).Error.ShouldBe(PhotoContentErrors.TooSmall);
        _processor.Renders.ShouldBe(0);
        _storage.Files.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_StoreTheRenderedSizesUnderTheProposal_When_Pending()
    {
        _processor.Probe = new PhotoProbe(PhotoFormat.Jpeg, new PhotoDimensions(3000, 4000));

        var proposed = (await Proposing().Handle(AProposal(), Ct)).Value!;

        proposed.ShouldSatisfyAllConditions(
            p => p.Status.ShouldBe(ProposalStatus.Pending),
            p => p.Pose.ShouldBe(_bird.Id),
            p => p.PoseName.ShouldBe(_bird.Values.Name),
            p => p.Photo.AltText!.Value.ShouldBe("Bird vue de face"),
            p => p.Dimensions.ShouldBe(new PhotoDimensions(3000, 4000)));
        _storage.Files.Keys.ShouldBe([proposed.Id]);
        _storage.StoresInReservation.ShouldBe([true]);
        _proposals.AddsInReservation.ShouldBe([true]);
        _proposals.Added.Single().Rights.ShouldBe(new RightsConfirmation(Alice.Id.AsConfirmingAccount(), Now));
        _reservation.Reserved.ShouldBe([(Alice.Id, _bird.Id)]);
        _unitOfWork.Saves.ShouldBe(1);
    }

    [Fact]
    public async Task Handle_Should_RecordASending_When_ProposalReceived()
    {
        await Proposing().Handle(AProposal(), Ct);

        _sendings.Sendings.ShouldBe([(Alice.Id, Now)]);
    }

    [Fact]
    public async Task Handle_Should_PublishThroughTheCatalogWithoutStoringUnderProposals_When_ContributorIsAValidator()
    {
        var publisher = new FakeCatalogPublisher { PhotoReservation = _reservation };

        var proposed = (await Proposing(publisher).Handle(AProposal(Bruno), Ct)).Value!;

        proposed.Status.ShouldBe(ProposalStatus.Accepted);
        var published = publisher.PublishedPhotos.ShouldHaveSingleItem();
        published.Source.ShouldBe(proposed.Id);
        published.Pose.ShouldBe(_bird.Id);
        published.Rights.ShouldBe(new RightsConfirmation(Bruno.Id.AsConfirmingAccount(), Now));
        published.Renditions.All.Count.ShouldBe(3);
        publisher.PhotoPublicationsInReservation.ShouldBe([true]);
        _storage.Files.ShouldBeEmpty();
        _storage.StoresInReservation.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_SaveNothing_When_CatalogRefusesTheDirectPublication()
    {
        var publisher = new FakeCatalogPublisher(ContributionErrors.PosePhotoLimitReached) { PhotoReservation = _reservation };

        (await Proposing(publisher).Handle(AProposal(Bruno), Ct)).Error.ShouldBe(ContributionErrors.PosePhotoLimitReached);

        _proposals.Added.ShouldBeEmpty();
        _unitOfWork.Saves.ShouldBe(0);
    }

    [Fact]
    public async Task Handle_Should_DeleteTheStoredSizes_When_SubmissionFailsUnderTheReservation()
    {
        var refusing = new FakeUnitOfWork(ContributionErrors.ProposalAlreadyDecided);

        (await Proposing(unitOfWork: refusing).Handle(AProposal(), Ct)).IsFailure.ShouldBeTrue();

        _storage.Files.ShouldBeEmpty();
        _storage.Deleted.ShouldHaveSingleItem();
    }

    [Fact]
    public async Task Handle_Should_DeleteTheStoredSizes_When_TheSaveThrows()
    {
        var throwing = new FakeUnitOfWork { OnSave = () => throw new InvalidOperationException("Base injoignable.") };

        await Should.ThrowAsync<InvalidOperationException>(() => Proposing(unitOfWork: throwing).Handle(AProposal(), Ct));

        _storage.Files.ShouldBeEmpty();
    }

    // --- Pending count (UX-61) ----------------------------------------------------------------

    [Fact]
    public async Task Handle_Should_ReturnThePendingCountAndTheMaximum_When_ContributorHasThreePending()
    {
        for (var n = 0; n < 3; n++) await Proposing().Handle(AProposal(), Ct);

        var count = (await new CountMyPendingPhotoProposalsHandler(_proposals).Handle(new CountMyPendingPhotoProposals(Alice.Id), Ct)).Value!;

        count.ShouldBe(new PendingPhotoProposalsCount(3, 10));
    }

    // --- Accepting ----------------------------------------------------------------------------

    private AcceptPosePhotoProposalHandler Accepting(FakeCatalogPublisher publisher, FakeCatalogPoses? catalogPoses = null) => new(
        new FakeValidators(BrunoDeciding, AliceDeciding), _proposals, catalogPoses ?? _catalogPoses, _reservation, _storage, publisher, _unitOfWork,
        new FixedTimeProvider(Now.AddDays(1)));

    [Fact]
    public async Task Handle_Should_NeitherSaveNorPublish_When_ThePoseNameCannotBeReadOnAcceptance()
    {
        var proposal = await APendingProposal();
        var publisher = new FakeCatalogPublisher();
        var saves = _unitOfWork.Saves;
        var failing = new FakeCatalogPoses(_bird) { NamesFailure = ContributionErrors.PoseNotFound };

        var accepted = await Accepting(publisher, failing).Handle(
            new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.None, null), Ct);

        accepted.Error.ShouldBe(ContributionErrors.PoseNotFound);
        _unitOfWork.Saves.ShouldBe(saves);
        publisher.PublishedPhotos.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_Fail_With_ProposedPhotoMissing_When_TheSizesOfThePendingProposalAreMissing()
    {
        var proposal = await APendingProposal();
        _storage.Files.Remove(proposal.Id);
        var publisher = new FakeCatalogPublisher();
        var saves = _unitOfWork.Saves;

        var accepted = await Accepting(publisher).Handle(
            new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.None, null), Ct);

        accepted.Error.ShouldBe(ContributionErrors.ProposedPhotoMissing);
        _unitOfWork.Saves.ShouldBe(saves);
        publisher.PublishedPhotos.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_ClaimTheDecisionThenPublishTheRetainedPhoto_When_Accepted()
    {
        var proposal = await APendingProposal();
        var publisher = new FakeCatalogPublisher { PhotoReservation = _reservation };
        var saves = _unitOfWork.Saves;

        var accepted = (await Accepting(publisher).Handle(
            new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.Create(null, "Léa Martín").Value!, null), Ct)).Value!;

        accepted.Status.ShouldBe(ProposalStatus.Accepted);
        accepted.HasAdjustments.ShouldBeTrue();
        accepted.PoseName.ShouldBe(_bird.Values.Name);
        _proposals.Updated.ShouldBe([proposal]);
        _unitOfWork.Saves.ShouldBe(saves + 1);
        var published = publisher.PublishedPhotos.ShouldHaveSingleItem();
        published.Photo.Credit.Value.ShouldBe("Léa Martín");
        published.Dimensions.ShouldBe(proposal.Dimensions);
        publisher.PhotoPublicationsInReservation.ShouldBe([true]);
        _reservation.Reserved[^1].ShouldBe((null, _bird.Id));
    }

    [Fact]
    public async Task Handle_Should_PublishTheContributorsRights_When_Accepted()
    {
        var proposal = await APendingProposal();
        var publisher = new FakeCatalogPublisher();

        await Accepting(publisher).Handle(new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.None, null), Ct);

        publisher.PublishedPhotos.Single().Rights.ShouldBe(new RightsConfirmation(Alice.Id.AsConfirmingAccount(), Now));
    }

    [Fact]
    public async Task Handle_Should_LeaveTheProposalPendingAndKeepItsSizes_When_CatalogReportsFivePhotos()
    {
        var proposal = await APendingProposal();
        var publisher = new FakeCatalogPublisher(ContributionErrors.PosePhotoLimitReached);

        var accepted = await Accepting(publisher).Handle(new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.None, null), Ct);

        accepted.Error.ShouldBe(ContributionErrors.PosePhotoLimitReached);
        _storage.Files.Keys.ShouldContain(proposal.Id);
        _storage.Deleted.ShouldBeEmpty();
    }

    [Fact]
    public async Task Handle_Should_DeleteTheProposalSizesAfterCommit_When_Accepted()
    {
        var proposal = await APendingProposal();

        await Accepting(new FakeCatalogPublisher()).Handle(new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.None, null), Ct);

        _storage.Deleted.ShouldBe([proposal.Id]);
        _storage.DeletesInReservation.ShouldBe([false]);
    }

    [Fact]
    public async Task Handle_Should_Fail_With_ProposalAlreadyDecided_When_DecidedMeanwhile()
    {
        var proposal = await APendingProposal();
        proposal.Reject(BrunoDeciding, RejectionReason.Create("Doublon.").Value!, Now);

        var accepted = await Accepting(new FakeCatalogPublisher()).Handle(
            new AcceptPosePhotoProposal(proposal.Id, BrunoDeciding.Id, PhotoAdjustments.None, null), Ct);

        accepted.Error.ShouldBe(ContributionErrors.ProposalAlreadyDecided);
    }

    [Fact]
    public async Task Handle_Should_Fail_With_ProposalNotFound_When_Unknown()
    {
        (await Accepting(new FakeCatalogPublisher()).Handle(
            new AcceptPosePhotoProposal(new PosePhotoProposalId(Guid.NewGuid()), BrunoDeciding.Id, PhotoAdjustments.None, null), Ct))
            .Error.ShouldBe(ContributionErrors.ProposalNotFound);
    }

    // --- Rejecting ----------------------------------------------------------------------------

    [Fact]
    public async Task Handle_Should_RecordTheRejectionAndDeleteTheSizes_When_Rejected()
    {
        var proposal = await APendingProposal();
        var reason = RejectionReason.Create("Floue.").Value!;

        var rejected = (await new RejectPosePhotoProposalHandler(
                new FakeValidators(BrunoDeciding), _proposals, _catalogPoses, _storage, _unitOfWork, new FixedTimeProvider(Now))
            .Handle(new RejectPosePhotoProposal(proposal.Id, BrunoDeciding.Id, reason), Ct)).Value!;

        rejected.Status.ShouldBe(ProposalStatus.Rejected);
        _proposals.Updated.ShouldBe([proposal]);
        _storage.Deleted.ShouldBe([proposal.Id]);
    }

    [Fact]
    public async Task Handle_Should_NotSaveTheRejection_When_ThePoseNameCannotBeRead()
    {
        var proposal = await APendingProposal();
        var saves = _unitOfWork.Saves;
        var failing = new FakeCatalogPoses(_bird) { NamesFailure = ContributionErrors.PoseNotFound };

        var rejected = await new RejectPosePhotoProposalHandler(
                new FakeValidators(BrunoDeciding), _proposals, failing, _storage, _unitOfWork, new FixedTimeProvider(Now))
            .Handle(new RejectPosePhotoProposal(proposal.Id, BrunoDeciding.Id, RejectionReason.Create("Floue.").Value!), Ct);

        rejected.Error.ShouldBe(ContributionErrors.PoseNotFound);
        _unitOfWork.Saves.ShouldBe(saves);
        _storage.Deleted.ShouldBeEmpty();
    }

    // --- Withdrawing --------------------------------------------------------------------------

    private WithdrawPosePhotoProposalHandler Withdrawing() => new(_proposals, _storage, _unitOfWork, new FixedTimeProvider(Now));

    [Fact]
    public async Task Handle_Should_RemoveTheProposalAndDeleteItsSizes_When_ContributorWithdraws()
    {
        var proposal = await APendingProposal();

        (await Withdrawing().Handle(new WithdrawPosePhotoProposal(proposal.Id, Alice.Id), Ct)).IsSuccess.ShouldBeTrue();

        _proposals.Removed.ShouldBe([proposal]);
        _storage.Deleted.ShouldBe([proposal.Id]);
    }

    [Fact]
    public async Task Handle_Should_KeepTheSendingRecorded_When_Withdrawn()
    {
        var proposal = await APendingProposal();

        await Withdrawing().Handle(new WithdrawPosePhotoProposal(proposal.Id, Alice.Id), Ct);

        _sendings.Sendings.ShouldHaveSingleItem();
    }

    [Fact]
    public async Task Handle_Should_Fail_With_ProposalNotFound_When_AnotherAccountWithdraws()
    {
        var proposal = await APendingProposal();

        (await Withdrawing().Handle(new WithdrawPosePhotoProposal(proposal.Id, Bruno.Id), Ct)).Error.ShouldBe(ContributionErrors.ProposalNotFound);
        _storage.Deleted.ShouldBeEmpty();
    }

    // --- Reading the photo (Q318) -------------------------------------------------------------

    private GetProposedPhotoRenditionHandler Reading() => new(_proposals, new FakeValidators(BrunoDeciding, AliceDeciding), _storage);

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Handle_Should_ReturnTheSize_When_ContributorOrValidatorReads(bool byTheContributor)
    {
        var proposal = await APendingProposal();
        var viewer = byTheContributor ? Alice.Id : Bruno.Id;

        var content = (await Reading().Handle(new GetProposedPhotoRendition(proposal.Id, PhotoRendition.Page, viewer), Ct)).Value!;

        ((MemoryStream)content).ToArray().ShouldBe(new byte[] { 2 });
    }

    [Fact]
    public async Task Handle_Should_Fail_With_ProposalNotFound_When_OtherUserVisitorOrRejected()
    {
        var proposal = await APendingProposal();

        (await Reading().Handle(new GetProposedPhotoRendition(proposal.Id, PhotoRendition.Page, new ContributorId(Guid.NewGuid())), Ct))
            .Error.ShouldBe(ContributionErrors.ProposalNotFound);
        (await Reading().Handle(new GetProposedPhotoRendition(proposal.Id, PhotoRendition.Page, Viewer: null), Ct))
            .Error.ShouldBe(ContributionErrors.ProposalNotFound);
        proposal.Reject(BrunoDeciding, RejectionReason.Create("Floue.").Value!, Now);
        (await Reading().Handle(new GetProposedPhotoRendition(proposal.Id, PhotoRendition.Page, Alice.Id), Ct))
            .Error.ShouldBe(ContributionErrors.ProposalNotFound);
    }

}
