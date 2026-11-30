namespace AcroFunJam.Api.Endpoints.Common;

/// <summary>The addresses of the generated sizes of a photo, under the origin of the API (ADR 0039).</summary>
public sealed record PhotoSourcesResponse(string Thumbnail, string Page, string Enlarged);
