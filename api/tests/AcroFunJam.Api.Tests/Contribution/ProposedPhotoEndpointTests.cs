using System.Net;
using AcroFunJam.Application.Common;
using AcroFunJam.Application.Contribution.GetProposedPhotoRendition;
using AcroFunJam.Domain.Common;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using AcroFunJam.TestSupport;

namespace AcroFunJam.Api.Tests.Contribution;

/// <summary>
/// A size of the photo of a pending proposal (story 11, Q318, ADR 0042): never cached by anybody, and never sniffed as another type
/// than <c>image/webp</c>. Who may see it is decided by the use case, replaced here.
/// </summary>
public sealed class ProposedPhotoEndpointTests(ProposedPhotoEndpointTests.ApiWithAProposedPhoto api)
    : IClassFixture<ProposedPhotoEndpointTests.ApiWithAProposedPhoto>
{
    private static readonly byte[] Content = [1, 2, 3];
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task GetProposedPhoto_Should_ForbidCachingAndSniffing_When_TheSizeIsServed()
    {
        using var client = api.CreateClient();

        using var response = await client.GetAsync(
            new Uri($"/contribution/pose-photo-proposals/{Guid.NewGuid()}/photo/page", UriKind.Relative), Ct);

        response.StatusCode.ShouldBe(HttpStatusCode.OK);
        response.Content.Headers.ContentType!.MediaType.ShouldBe("image/webp");
        response.Headers.CacheControl!.Private.ShouldBeTrue();
        response.Headers.CacheControl.NoStore.ShouldBeTrue();
        response.Headers.GetValues("X-Content-Type-Options").ShouldBe(["nosniff"]);
        (await response.Content.ReadAsByteArrayAsync(Ct)).ShouldBe(Content);
    }

    public sealed class ApiWithAProposedPhoto : WebApplicationFactory<Program>
    {
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Testing");
            builder.UseOwnVideoWorkspace();
            builder.UseSetting("Catalog:SeedInitialTagList", "false");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IQueryHandler<GetProposedPhotoRendition, Stream>>();
                services.AddSingleton<IQueryHandler<GetProposedPhotoRendition, Stream>, AnyProposedPhoto>();
            });
        }
    }

    private sealed class AnyProposedPhoto : IQueryHandler<GetProposedPhotoRendition, Stream>
    {
        public Task<Result<Stream>> Handle(GetProposedPhotoRendition query, CancellationToken ct) =>
            Task.FromResult(Result<Stream>.Success(new MemoryStream(Content)));
    }
}
