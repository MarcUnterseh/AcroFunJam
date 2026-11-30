using System.Globalization;
using System.Net;
using Amazon.S3;
using Amazon.S3.Model;
using AcroFunJam.Application.Contribution;
using AcroFunJam.Application.Photos;
using AcroFunJam.Domain.Contribution;
using Microsoft.Extensions.Logging;

namespace AcroFunJam.Infrastructure.Photos;

/// <summary>
/// S3 adapter of <see cref="IProposedPhotoStorage"/> (ADR 0042): the private bucket of the photos (<see cref="PhotoStorageOptions"/>),
/// keys <c>proposals/{proposalId}/{size}.webp</c>, apart from those of the catalog (<c>poses/…</c>); the dimensions of each size are kept
/// in its metadata, to hand the sizes over to the catalog on acceptance. A deletion is at best: its failure is logged, never thrown.
/// </summary>
public sealed partial class S3ProposedPhotoStorage(PhotoStorageOptions options, ILogger<S3ProposedPhotoStorage> logger) : IProposedPhotoStorage, IDisposable
{
    private const string WidthMetadata = "x-amz-meta-width";
    private const string HeightMetadata = "x-amz-meta-height";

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

    public async Task Store(PosePhotoProposalId proposal, PhotoRenditions renditions, CancellationToken ct)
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
            var request = new PutObjectRequest
            {
                BucketName = options.Bucket,
                Key = Key(proposal, rendition.Rendition),
                InputStream = content,
                ContentType = "image/webp",
                UseChunkEncoding = false,
            };
            request.Metadata.Add(WidthMetadata, rendition.Width.ToString(CultureInfo.InvariantCulture));
            request.Metadata.Add(HeightMetadata, rendition.Height.ToString(CultureInfo.InvariantCulture));
            await Client.PutObjectAsync(request, ct);
        }
    }

    public async Task<PhotoRenditions?> Read(PosePhotoProposalId proposal, CancellationToken ct)
    {
        var read = new List<RenderedPhoto>();
        foreach (var rendition in Renditions)
        {
            try
            {
                using var response = await Client.GetObjectAsync(options.Bucket, Key(proposal, rendition), ct);
                // A size without its dimensions cannot be handed over to the catalog: the proposal is treated as without its files.
                if (Dimension(response.Metadata[WidthMetadata]) is not { } width || Dimension(response.Metadata[HeightMetadata]) is not { } height)
                    return null;
                using var content = new MemoryStream();
                await response.ResponseStream.CopyToAsync(content, ct);
                read.Add(new RenderedPhoto(rendition, width, height, content.ToArray()));
            }
            catch (AmazonS3Exception e) when (e.StatusCode == HttpStatusCode.NotFound)
            {
                return null;
            }
        }

        return new PhotoRenditions(read);
    }

    public async Task<Stream?> Open(PosePhotoProposalId proposal, PhotoRendition rendition, CancellationToken ct)
    {
        try
        {
            using var response = await Client.GetObjectAsync(options.Bucket, Key(proposal, rendition), ct);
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

    public async Task Delete(PosePhotoProposalId proposal, CancellationToken ct)
    {
        try
        {
            await Client.DeleteObjectsAsync(new DeleteObjectsRequest
            {
                BucketName = options.Bucket,
                Objects = [.. Renditions.Select(r => new KeyVersion { Key = Key(proposal, r) })],
            }, ct);
        }
#pragma warning disable CA1031 // At best, as the port promises: the decision or the withdrawal is already saved.
        catch (Exception e) when (e is not OperationCanceledException)
#pragma warning restore CA1031
        {
            // Its sizes become orphans, swept later (ADR 0039, ADR 0042).
            LogDeletionFailed(logger, proposal.Value, e);
        }
    }

    public void Dispose()
    {
        if (_lazyClient.IsValueCreated) _lazyClient.Value.Dispose();
    }

    private static string Key(PosePhotoProposalId proposal, PhotoRendition rendition) =>
        $"proposals/{proposal.Value}/{rendition.ToString().ToLowerInvariant()}.webp";

    private static int? Dimension(string? stored) =>
        int.TryParse(stored, CultureInfo.InvariantCulture, out var value) && value > 0 ? value : null;

    [LoggerMessage(Level = LogLevel.Warning, Message = "The sizes of the photo proposal {ProposalId} could not be deleted.")]
    private static partial void LogDeletionFailed(ILogger logger, Guid proposalId, Exception exception);
}
