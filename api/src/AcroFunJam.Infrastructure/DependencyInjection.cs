using AcroFunJam.Application.Photos;
using AcroFunJam.Application.Catalog.GetPosePage;
using AcroFunJam.Application.Catalog.GetPublishedItems;
using AcroFunJam.Application.Repertoire;
using AcroFunJam.Infrastructure.Persistence.Repertoire;
using AcroFunJam.Application.Catalog.GetPublishedGraph;
using AcroFunJam.Application.Catalog.ListPublishedPoses;
using AcroFunJam.Application.Catalog.ListPublishedTransitions;
using AcroFunJam.Application.Catalog;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.FlowGeneration;
using AcroFunJam.Application.Identity.GetAccountEmails;
using AcroFunJam.Application.Identity;
using AcroFunJam.Domain.FlowGeneration;
using AcroFunJam.Infrastructure.ContextIntegration;
using AcroFunJam.Infrastructure.FlowGeneration;
using AcroFunJam.Infrastructure.Persistence.Catalog;
using AcroFunJam.Infrastructure.Persistence.Contribution;
using AcroFunJam.Infrastructure.Persistence.Identity;
using AcroFunJam.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

using AcroFunJam.Infrastructure.Photos;
using AcroFunJam.Infrastructure.Videos;

namespace AcroFunJam.Infrastructure;

public static class DependencyInjection
{
    /// <summary>Registers the adapters (EF Core persistence, clock, external services).</summary>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddSingleton(TimeProvider.System);
        services.AddDbContext<AcroFunJamDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("AcroFunJam")));
        services.AddScoped<TrackedAggregates>();
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();

        // Catalog
        services.AddSingleton(CatalogUniqueConstraints.PoseNameKey);
        services.AddSingleton(CatalogConcurrencyConflicts.PoseRevisedMeanwhile);
        services.AddScoped<IPublishedPosesReader, EfPublishedPosesReader>();
        services.AddScoped<IPublishedTransitionsReader, EfPublishedTransitionsReader>();
        services.AddScoped<IPublishedGraphReader, EfPublishedGraphReader>();
        services.AddScoped<IPoseRepository, EfPoseRepository>();
        services.AddSingleton(CatalogUniqueConstraints.TransitionNamedSlot);
        services.AddSingleton(CatalogUniqueConstraints.TransitionUnnamedSlot);
        services.AddScoped<ITransitionRepository, EfTransitionRepository>();
        services.AddScoped<IPoseTransitionsReader, EfPoseTransitionsReader>();
        services.AddSingleton(CatalogUniqueConstraints.TagNameKey);
        services.AddScoped<ITagListRepository, EfTagListRepository>();
        services.AddScoped<ITagCarriersReader, EfTagCarriersReader>();
        services.AddScoped<ITagListLock, PgTagListLock>(); // shared by the writers of tags, exclusive for a removal (ADR 0033)
        services.AddScoped<IPosePhotosRepository, EfPosePhotosRepository>();
        services.AddScoped<IPosePhotosLock, PgPosePhotosLock>(); // pose-photos:<id>, independent of the lock of the pose (ADR 0039)
        services.AddSingleton<IPhotoProcessor, MagickPhotoProcessor>();
        services.AddSingleton(configuration.GetSection(PhotoStorageOptions.Section).Get<PhotoStorageOptions>() ?? new PhotoStorageOptions());
        services.AddSingleton<IPhotoStorage, S3PhotoStorage>();
        services.AddScoped<ITransitionVideosRepository, EfTransitionVideosRepository>();
        services.AddScoped<ITransitionVideosLock, PgTransitionVideosLock>(); // transition-videos:<id>, never taken with another lock (ADR 0041)
        services.AddScoped<IVideoPreparationQueue, PgVideoPreparationQueue>();
        // ffmpeg and ffprobe as external processes (ADR 0041); the files in the bucket of the photos.
        services.AddSingleton(configuration.GetSection(VideoProcessingOptions.Section).Get<VideoProcessingOptions>() ?? new VideoProcessingOptions());
        services.AddSingleton<FfprobeVideoProbe>();
        services.AddSingleton<FfmpegVideoPreparer>();
        services.AddSingleton<IVideoProcessor, FfmpegVideoProcessor>();
        services.AddSingleton<IVideoStorage, S3VideoStorage>();

        // Identity
        services.AddScoped<IAccountRepository, EfAccountRepository>();
        services.AddScoped<IAccountEmailsReader, EfAccountEmailsReader>();

        // Contribution
        services.AddSingleton(ContributionUniqueConstraints.PendingPoseNameKey);
        services.AddSingleton(ContributionUniqueConstraints.PendingRevisionReservedNameKey);
        services.AddSingleton(ContributionUniqueConstraints.PendingRevisionOfPose);
        services.AddSingleton(ContributionUniqueConstraints.PendingTransitionNamedSlot);
        services.AddSingleton(ContributionUniqueConstraints.PendingTransitionUnnamedSlot);
        services.AddSingleton(ContributionConcurrencyConflicts.PoseProposalDecided);
        services.AddSingleton(ContributionConcurrencyConflicts.PoseRevisionProposalDecided);
        services.AddSingleton(ContributionConcurrencyConflicts.TransitionProposalDecided);
        services.AddSingleton(ContributionConcurrencyConflicts.PosePhotoProposalDecided);
        services.AddScoped<IPoseProposalRepository, EfPoseProposalRepository>();
        services.AddScoped<IPendingPoseProposalsReader, EfPendingPoseProposalsReader>();
        services.AddScoped<IMyPoseProposalsReader, EfMyPoseProposalsReader>();
        services.AddScoped<IPoseRevisionProposalRepository, EfPoseRevisionProposalRepository>();
        services.AddScoped<IPendingPoseRevisionsReader, EfPendingPoseRevisionsReader>();
        services.AddScoped<IMyPoseRevisionsReader, EfMyPoseRevisionsReader>();
        services.AddScoped<ITransitionProposalRepository, EfTransitionProposalRepository>();
        services.AddScoped<IPendingTransitionProposalsReader, EfPendingTransitionProposalsReader>();
        services.AddScoped<IMyTransitionProposalsReader, EfMyTransitionProposalsReader>();
        // Story 11 (ADR 0042): the photo proposals, their sizes under proposals/ in the bucket of the photos.
        services.AddScoped<EfPosePhotoProposalRepository>();
        services.AddScoped<IPosePhotoProposalRepository>(sp => sp.GetRequiredService<EfPosePhotoProposalRepository>());
        services.AddScoped<IPosePhotoProposalsReader>(sp => sp.GetRequiredService<EfPosePhotoProposalRepository>());
        services.AddScoped<IPhotoSendingLog, EfPhotoSendingLog>();
        services.AddSingleton<IProposedPhotoStorage, S3ProposedPhotoStorage>();

        // Repertoire (story 15, ADR 0043)
        services.AddScoped<EfMasteryRepository>();
        services.AddScoped<IMasteryRepository>(sp => sp.GetRequiredService<EfMasteryRepository>());
        services.AddScoped<IMasteriesReader>(sp => sp.GetRequiredService<EfMasteryRepository>());
        services.AddScoped<IMasteryLock, PgMasteryLock>(); // mastery:<practitioner>:<kind>:<id>, never taken with another lock
        services.AddScoped<IPublishedItemsReader, EfPublishedItemsReader>();

        // Anti-corruption layers between contexts (ADR 0016)
        services.AddScoped<IContributors, IdentityContributors>();
        services.AddScoped<IValidators, IdentityValidators>();
        services.AddScoped<IContributorEmails, IdentityContributorEmails>();
        services.AddScoped<ICatalogPublisher, CatalogPublisher>();
        services.AddScoped<ICatalogPoseNames, CatalogPoseNames>();
        services.AddScoped<ICatalogPoses, CatalogPoses>();
        services.AddScoped<ICatalogTransitions, CatalogTransitions>();
        services.AddScoped<ICatalogTags, CatalogTags>();
        services.AddScoped<IPublishedGraphSource, CatalogPublishedGraph>();
        services.AddScoped<IPublishedCatalogItems, CatalogPublishedItems>(); // Repertoire → Catalog (ADR 0043)
        services.AddSingleton<IRandomSource, SystemRandomSource>();
        services.AddScoped<IPendingTagCarriers, ContributionPendingTagCarriers>();
        services.AddScoped<IPendingPoseRevisions, ContributionPendingPoseRevisions>(); // read by the Catalog tagging a pose (ADR 0036)
        services.AddScoped<IPoseTaggingLock, PgPoseTaggingLock>(); // read by the Catalog removing a tag (ADR 0033)
        services.AddScoped<IPoseReservation, PgPoseReservation>(); // names of both contexts (ADR 0017)
        services.AddScoped<ITransitionReservation, PgTransitionReservation>(); // places between poses of both contexts (ADR 0029)
        services.AddScoped<ICatalogPhotos, CatalogPhotos>();
        services.AddScoped<IPhotoProposalReservation, PgPhotoProposalReservation>(); // photo-proposals:<contributor> then pose-photos:<pose> (ADR 0042)

        return services;
    }
}
