using AcroFunJam.Application.Photos;
using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using AcroFunJam.Application.Catalog;
using AcroFunJam.Domain.Catalog;
using Microsoft.Extensions.Logging;

namespace AcroFunJam.Infrastructure.Photos;

/// <summary>Where the generated sizes are stored (section <c>PhotoStorage</c> of the configuration, ADR 0039).</summary>
public sealed class PhotoStorageOptions
{
    public const string Section = "PhotoStorage";

    /// <summary>The address of the object storage compatible with S3 (RustFS in development).</summary>
    public string ServiceUrl { get; set; } = string.Empty;

    public string Bucket { get; set; } = "acrofunjam-photos";

    public string AccessKey { get; set; } = string.Empty;

    public string SecretKey { get; set; } = string.Empty;

    /// <summary>Creates the bucket at the first photo (development and tests); false when the bucket is provisioned with the storage.</summary>
    public bool CreateBucket { get; set; } = true;

    /// <summary>The client of the bucket, shared by the photos of the catalog and the photos proposed (ADR 0039, ADR 0042).</summary>
    internal AmazonS3Client CreateClient() => new(
        new BasicAWSCredentials(AccessKey, SecretKey),
        new AmazonS3Config
        {
            ServiceURL = ServiceUrl,
            ForcePathStyle = true,
            AuthenticationRegion = "us-east-1",
            // Cloudflare R2 (ADR 0040) rejects the trailing checksums the SDK adds by default.
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
        });
}

/// <summary>
/// S3 adapter of <see cref="IPhotoStorage"/> (ADR 0039, RustFS in development and in the tests): a private bucket, keys <c>poses/{photoId}/{size}.webp</c>, without any
/// personal data. A deletion is at best: its failure is logged, never thrown.
/// </summary>
public sealed partial class S3PhotoStorage(PhotoStorageOptions options, ILogger<S3PhotoStorage> logger) : IPhotoStorage, IDisposable
{
    // Created at the first use: a host that never touches the photos (tests, a misconfigured storage) still starts.
    private readonly Lazy<AmazonS3Client> _lazyClient = new(options.CreateClient);

    private AmazonS3Client Client => _lazyClient.Value;

    private static readonly PhotoRendition[] Renditions = Enum.GetValues<PhotoRendition>();

    private volatile bool _bucketReady;

    /// <summary>Creates the bucket when it does not exist (development and tests).</summary>
    public async Task EnsureBucket(CancellationToken ct)
    {
        try
        {
            await Client.PutBucketAsync(new PutBucketRequest { BucketName = options.Bucket }, ct);
        }
        catch (AmazonS3Exception e) when (e.ErrorCode is "BucketAlreadyOwnedByYou" or "BucketAlreadyExists")
        {
        }
    }

    public async Task Store(PhotoId photo, PhotoRenditions renditions, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(renditions);
        if (options.CreateBucket && !_bucketReady)
        {
            await EnsureBucket(ct);
            _bucketReady = true;
        }

        foreach (var rendition in renditions.All)
        {
            using var content = new MemoryStream(rendition.Content.ToArray());
            await Client.PutObjectAsync(new PutObjectRequest
            {
                BucketName = options.Bucket,
                Key = Key(photo, rendition.Rendition),
                InputStream = content,
                ContentType = "image/webp",
                // In one signed piece: a size weighs a few hundred kB at most, and R2 does not take every streamed sending.
                UseChunkEncoding = false,
            }, ct);
        }
    }

    public async Task<Stream?> Open(PhotoId photo, PhotoRendition rendition, CancellationToken ct)
    {
        try
        {
            using var response = await Client.GetObjectAsync(options.Bucket, Key(photo, rendition), ct);
            var content = new MemoryStream();
            await response.ResponseStream.CopyToAsync(content, ct);
            content.Position = 0;
            return content;
        }
        catch (AmazonS3Exception e) when (e.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task Delete(PhotoId photo, CancellationToken ct)
    {
        try
        {
            await Client.DeleteObjectsAsync(new DeleteObjectsRequest
            {
                BucketName = options.Bucket,
                Objects = [.. Renditions.Select(r => new KeyVersion { Key = Key(photo, r) })],
            }, ct);
        }
#pragma warning disable CA1031 // At best, as the port promises: the removal is already saved, a failure here never undoes it.
        catch (Exception e) when (e is not OperationCanceledException)
#pragma warning restore CA1031
        {
            // The photo is already removed from the catalog: its sizes become orphans, swept later (ADR 0039).
            LogDeletionFailed(logger, photo.Value, e);
        }
    }

    public void Dispose()
    {
        if (_lazyClient.IsValueCreated) _lazyClient.Value.Dispose();
    }

    private static string Key(PhotoId photo, PhotoRendition rendition) =>
        $"poses/{photo.Value}/{rendition.ToString().ToLowerInvariant()}.webp";

    [LoggerMessage(Level = LogLevel.Warning, Message = "The sizes of the removed photo {PhotoId} could not be deleted.")]
    private static partial void LogDeletionFailed(ILogger logger, Guid photoId, Exception exception);
}
