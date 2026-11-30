using System.Globalization;
using System.Text.RegularExpressions;

namespace AcroFunJam.Specs.Support.Catalog;

/// <summary>
/// The texts and the confirmation of a photo sent by a step (stories 10 and 11), read from the end of the step: « , avec le texte
/// alternatif « … » et le crédit « … » », « , sans crédit », « , sans cocher la case des droits »…; the defaults otherwise.
/// </summary>
public static partial class PhotoDetails
{
    public const string DefaultAltText = "Photo de test";
    public const string DefaultCredit = "Léa Martin";

    public static (string? AltText, string? Credit, bool Rights) Parse(string details)
    {
        string? altText = DefaultAltText;
        string? credit = DefaultCredit;
        var rights = true;
        var altTextGiven = AltTextGiven().Match(details);
        if (altTextGiven.Success) altText = Unquoted(altTextGiven.Groups[1].Value);
        var creditGiven = CreditGiven().Match(details);
        if (creditGiven.Success) credit = Unquoted(creditGiven.Groups[1].Value);
        if (LongAltText().Match(details) is { Success: true } longAlt)
            altText = new string('a', int.Parse(longAlt.Groups[1].Value, CultureInfo.InvariantCulture));
        if (LongCredit().Match(details) is { Success: true } longCredit)
            credit = new string('l', int.Parse(longCredit.Groups[1].Value, CultureInfo.InvariantCulture));
        if (details.Contains("sans texte alternatif", StringComparison.Ordinal)) altText = null;
        if (details.Contains("un texte alternatif fait seulement d'espaces", StringComparison.Ordinal)) altText = "     ";
        if (details.Contains("sans crédit", StringComparison.Ordinal)) credit = null;
        if (details.Contains("sans cocher la case des droits", StringComparison.Ordinal)) rights = false;
        return (altText, credit, rights);
    }

    /// <summary>« Léa Martin » is written with a space on each side of the text inside the quotes.</summary>
    public static string Unquoted(string quoted) =>
        quoted.StartsWith(' ') && quoted.EndsWith(' ') && !quoted.StartsWith("  ", StringComparison.Ordinal) ? quoted[1..^1] : quoted;

    [GeneratedRegex("le texte alternatif «(.*?)»(?: et|$)")]
    private static partial Regex AltTextGiven();

    [GeneratedRegex("le crédit «(.*?)»$")]
    private static partial Regex CreditGiven();

    [GeneratedRegex(@"un texte alternatif de (\d+) caractères")]
    private static partial Regex LongAltText();

    [GeneratedRegex(@"un crédit de (\d+) caractères")]
    private static partial Regex LongCredit();
}
