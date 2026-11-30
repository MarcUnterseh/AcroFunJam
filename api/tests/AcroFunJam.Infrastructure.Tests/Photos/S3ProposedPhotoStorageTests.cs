using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;
using AcroFunJam.Infrastructure.Photos;
using DotNet.Testcontainers.Builders;
using DotNet.Testcontainers.Containers;
using Microsoft.Extensions.Logging.Abstractions;

namespace AcroFunJam.Infrastructure.Tests.Photos;

/// <summary>
/// The storage of the sizes of the photos proposed (story 11, ADR 0042), on RustFS: under <c>proposals/{proposalId}/</c> in the private
/// bucket of the photos, apart from the photos of the catalog; read back whole to be handed over to the catalog on acceptance.
/// </summary>
[Trait("Category", "Integration")]
public sealed class S3ProposedPhotoStorageTests : IAsyncLifetime
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private const string AccessKey = "acrofunjam";
    private const string SecretKey = "acrofunjam-secret";
    private const string Bucket = "acrofunjam-photos";

    private readonly IContainer _rustfs = new ContainerBuilder("rustfs/rustfs:1.0.4")
        .WithEnvironment("RUSTFS_ACCESS_KEY", AccessKey)
        .WithEnvironment("RUSTFS_SECRET_KEY", SecretKey)
        .WithPortBinding(9000, assignRandomHostPort: true)
        .WithWaitStrategy(Wait.ForUnixContainer().UntilInternalTcpPortIsAvailable(9000))
        .Build();

    private S3ProposedPhotoStorage _storage = null!;

    private string ServiceUrl => $"http://{_rustfs.Hostname}:{_rustfs.GetMappedPublicPort(9000)}";

    public async ValueTask InitializeAsync()
    {
        await _rustfs.StartAsync(Ct);
        _storage = new S3ProposedPhotoStorage(
            new PhotoStorageOptions { ServiceUrl = ServiceUrl, Bucket = Bucket, AccessKey = AccessKey, SecretKey = SecretKey },
            NullLogger<S3ProposedPhotoStorage>.Instance);
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await _storage.EnsureBucket(Ct);
                return;
            }
            catch (Exception) when (attempt < 30)
            {
                await Task.Delay(500, Ct);
            }
        }
    }

    public async ValueTask DisposeAsync()
    {
        _storage.Dispose();
        await _rustfs.DisposeAsync();
    }

    private static PhotoRenditions Renditions() => new(
    [
        new RenderedPhoto(PhotoRendition.Thumbnail, 192, 192, new byte[] { 1, 2 }),
        new RenderedPhoto(PhotoRendition.Page, 900, 1200, new byte[] { 3, 4, 5 }),
        new RenderedPhoto(PhotoRendition.Enlarged, 1800, 2400, new byte[] { 6 }),
    ]);

    [Fact]
    public async Task Store_Should_WriteUnderTheProposalsPrefix()
    {
        var proposal = new PosePhotoProposalId(Guid.NewGuid());

        await _storage.Store(proposal, Renditions(), Ct);

        using var client = new AmazonS3Client(
            new BasicAWSCredentials(AccessKey, SecretKey), new AmazonS3Config { ServiceURL = ServiceUrl, ForcePathStyle = true, AuthenticationRegion = "us-east-1" });
        var keys = (await client.ListObjectsV2Async(new ListObjectsV2Request { BucketName = Bucket, Prefix = "proposals/" }, Ct)).S3Objects.Select(o => o.Key);
        keys.ShouldBe(
            [$"proposals/{proposal.Value}/enlarged.webp", $"proposals/{proposal.Value}/page.webp", $"proposals/{proposal.Value}/thumbnail.webp"],
            ignoreOrder: true);
    }

    [Fact]
    public async Task Read_Should_ReturnEverySize()
    {
        var proposal = new PosePhotoProposalId(Guid.NewGuid());
        await _storage.Store(proposal, Renditions(), Ct);

        var read = (await _storage.Read(proposal, Ct)).ShouldNotBeNull();

        read.All.Select(r => (r.Rendition, r.Width, r.Height, Convert.ToHexString(r.Content.Span)))
            .ShouldBe(Renditions().All.Select(r => (r.Rendition, r.Width, r.Height, Convert.ToHexString(r.Content.Span))), ignoreOrder: true);
    }

    [Fact]
    public async Task Read_Should_ReturnNothing_When_NotStored()
    {
        (await _storage.Read(new PosePhotoProposalId(Guid.NewGuid()), Ct)).ShouldBeNull();
    }

    [Fact]
    public async Task Read_Should_ReturnNothing_When_ADimensionIsMissingFromTheMetadata()
    {
        var proposal = new PosePhotoProposalId(Guid.NewGuid());
        using var client = new AmazonS3Client(
            new BasicAWSCredentials(AccessKey, SecretKey), new AmazonS3Config { ServiceURL = ServiceUrl, ForcePathStyle = true, AuthenticationRegion = "us-east-1" });
        foreach (var size in new[] { "thumbnail", "page", "enlarged" })
        {
            var request = new PutObjectRequest
            {
                BucketName = Bucket, Key = $"proposals/{proposal.Value}/{size}.webp", ContentBody = "x", UseChunkEncoding = false,
            };
            request.Metadata.Add("x-amz-meta-width", "900");
            await client.PutObjectAsync(request, Ct);
        }

        (await _storage.Read(proposal, Ct)).ShouldBeNull();
    }

    [Fact]
    public async Task Open_Should_GiveTheSize_When_Stored()
    {
        var proposal = new PosePhotoProposalId(Guid.NewGuid());
        await _storage.Store(proposal, Renditions(), Ct);

        await using var content = (await _storage.Open(proposal, PhotoRendition.Page, Ct)).ShouldNotBeNull();
        using var memory = new MemoryStream();
        await content.CopyToAsync(memory, Ct);
        memory.ToArray().ShouldBe(new byte[] { 3, 4, 5 });
    }

    [Fact]
    public async Task Delete_Should_DeleteEverySize_When_Stored()
    {
        var proposal = new PosePhotoProposalId(Guid.NewGuid());
        await _storage.Store(proposal, Renditions(), Ct);

        await _storage.Delete(proposal, Ct);

        (await _storage.Read(proposal, Ct)).ShouldBeNull();
        (await _storage.Open(proposal, PhotoRendition.Thumbnail, Ct)).ShouldBeNull();
    }

    [Fact]
    public async Task Delete_Should_LogAndNotThrow_When_StorageFails()
    {
        using var unreachable = new S3ProposedPhotoStorage(
            new PhotoStorageOptions { ServiceUrl = "http://127.0.0.1:1", Bucket = Bucket, AccessKey = "a", SecretKey = "b" },
            NullLogger<S3ProposedPhotoStorage>.Instance);

        await Should.NotThrowAsync(() => unreachable.Delete(new PosePhotoProposalId(Guid.NewGuid()), Ct));
    }
}
