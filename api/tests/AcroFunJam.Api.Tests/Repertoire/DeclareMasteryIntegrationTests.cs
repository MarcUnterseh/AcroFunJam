using AcroFunJam.Api.Tests.Contribution;
using AcroFunJam.Application.Catalog.PublishPose;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Repertoire.DeclareMastery;
using AcroFunJam.Application.Repertoire.GetMyRepertoire;
using AcroFunJam.Domain.Catalog;
using AcroFunJam.Domain.Identity;
using AcroFunJam.Domain.Repertoire;
using AcroFunJam.Domain.SharedKernel;
using Microsoft.Extensions.DependencyInjection;

namespace AcroFunJam.Api.Tests.Repertoire;

/// <summary>
/// « En base » then « en flyer » checked quickly on the same element (story 15, M1, M4, ADR 0043): the two declarations, sent at the
/// same time, are serialised by the lock of the mastery and both kept, without conflict.
/// </summary>
[Trait("Category", "Integration")]
public sealed class DeclareMasteryIntegrationTests(ApiWithDatabase api) : IClassFixture<ApiWithDatabase>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Handle_Should_KeepBothRoles_When_BaseAndFlyerDeclaredConcurrently()
    {
        var alice = new PractitionerId(await api.AnAccount(Role.User));
        PoseId bird;
        using (var scope = api.Services.CreateScope())
        {
            bird = (await scope.ServiceProvider.GetRequiredService<ICommandHandler<PublishPose, PoseId>>().Handle(new PublishPose(
                PoseName.Create($"Bird {Guid.NewGuid():N}"[..20]).Value!, Difficulty.Create(DifficultyLevel.Beginner, DifficultyLevel.Beginner).Value!,
                FlowBoundaries.Create(true, true).Value!, Source: null), Ct)).Value;
        }

        async Task Declare(PracticeRole role)
        {
            using var scope = api.Services.CreateScope();
            var declared = await scope.ServiceProvider.GetRequiredService<ICommandHandler<DeclareMastery, bool>>()
                .Handle(new DeclareMastery(alice, CatalogItem.Pose(bird.Value), role), Ct);
            declared.IsSuccess.ShouldBeTrue(declared.Error?.Code);
        }

        await Task.WhenAll(Declare(PracticeRole.Base), Declare(PracticeRole.Flyer), Declare(PracticeRole.Base), Declare(PracticeRole.Flyer));

        using var reading = api.Services.CreateScope();
        var repertoire = (await reading.ServiceProvider.GetRequiredService<IQueryHandler<GetMyRepertoire, PractitionerRepertoire>>()
            .Handle(new GetMyRepertoire(alice), Ct)).Value!;
        repertoire.Poses.ShouldHaveSingleItem().Roles.ShouldBe([PracticeRole.Base, PracticeRole.Flyer]);
    }
}
