using AcroFunJam.Api.Authorization;
using AcroFunJam.Domain.Identity;

namespace AcroFunJam.Api.Tests;

/// <summary>A refusal (403) names the missing capability: never the generic message for a known capability.</summary>
public sealed class ProblemDetailsAuthorizationResultHandlerTests
{
    private const string Generic = "Votre rôle ne permet pas cette action.";

    public static TheoryData<Capability> Capabilities() => [.. Enum.GetValues<Capability>()];

    [Theory]
    [MemberData(nameof(Capabilities))]
    public void Describe_Should_NameTheMissingCapability_When_ItIsKnown(Capability capability) =>
        ProblemDetailsAuthorizationResultHandler.Describe(capability).ShouldNotBe(Generic);

    [Fact]
    public void Describe_Should_TalkAboutTheRepertoire_When_KeepRepertoireIsMissing() =>
        ProblemDetailsAuthorizationResultHandler.Describe(Capability.KeepRepertoire)
            .ShouldBe("Il faut être connecté pour tenir un répertoire.");
}
