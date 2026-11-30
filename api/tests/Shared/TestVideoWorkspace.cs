using Microsoft.AspNetCore.Hosting;

namespace AcroFunJam.TestSupport;

/// <summary>
/// The local directories of the videos of a host of the tests (ADR 0041), its own: the Api empties them when it starts, and the
/// hosts of the tests run side by side. Shared by the test projects that start the Api; the directories of earlier runs, older
/// than a day, are deleted.
/// </summary>
internal static class TestVideoWorkspace
{
    /// <summary>Where the directories of the hosts of the tests are, in the temporary directory, all processes together.</summary>
    private static readonly string Hosts = Path.Combine(Path.GetTempPath(), "acrofunjam-test-hosts");

    /// <summary>
    /// The directory of this test process (its project and its process id): the test projects run in parallel, each only ever cleans
    /// its own directories and the directories of earlier runs.
    /// </summary>
    public static readonly string Root = Path.Combine(
        Hosts, $"{System.Reflection.Assembly.GetEntryAssembly()?.GetName().Name ?? "tests"}-{Environment.ProcessId}-{Guid.NewGuid():N}");

    static TestVideoWorkspace()
    {
        if (!Directory.Exists(Hosts)) return;
        try
        {
            foreach (var old in new DirectoryInfo(Hosts).EnumerateDirectories().Where(d => d.CreationTimeUtc < DateTime.UtcNow.AddDays(-1)))
            {
                try
                {
                    old.Delete(recursive: true);
                }
                catch (Exception e) when (e is IOException or UnauthorizedAccessException)
                {
                    // In use, or deleted meanwhile by another test process: deleted by a later run.
                }
            }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            // Another test process cleans at the same time.
        }
    }

    /// <summary>Gives this host directories of its own.</summary>
    public static IWebHostBuilder UseOwnVideoWorkspace(this IWebHostBuilder builder)
    {
        var directory = Path.Combine(Root, Guid.NewGuid().ToString("N"));
        return builder
            .UseSetting("VideoProcessing:UploadDirectory", Path.Combine(directory, "uploads"))
            .UseSetting("VideoProcessing:WorkDirectory", Path.Combine(directory, "videos"));
    }
}
