using AcroFunJam.Domain.Common;

namespace AcroFunJam.Domain.Repertoire;

/// <summary>Expected errors of the Repertoire context, with stable codes (ADR 0007, ADR 0043).</summary>
public static class RepertoireErrors
{
    /// <summary>A practice role is base or flyer (M1, M2).</summary>
    public static readonly Error UnknownPracticeRole =
        new("repertoire.unknown-practice-role", "Ce rôle de pratique n'existe pas : en base ou en flyer seulement.");

    /// <summary>Only a published pose is declared (M7): a pending or unknown pose is not found.</summary>
    public static readonly Error PoseNotFound = new("repertoire.pose-not-found", "Cette pose n'est pas dans le catalogue.");

    /// <summary>Only a published transition is declared (M7): a pending or unknown transition is not found.</summary>
    public static readonly Error TransitionNotFound =
        new("repertoire.transition-not-found", "Cette transition n'est pas dans le catalogue.");
}
