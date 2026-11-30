using Microsoft.AspNetCore.Http.Metadata;

namespace AcroFunJam.Api.Endpoints.Common;

/// <summary>The limit of the body of a request, for one endpoint (ADR 0039).</summary>
internal sealed class RequestSizeLimitMetadata(long limit) : IRequestSizeLimitMetadata
{
    public long? MaxRequestBodySize => limit;
}
