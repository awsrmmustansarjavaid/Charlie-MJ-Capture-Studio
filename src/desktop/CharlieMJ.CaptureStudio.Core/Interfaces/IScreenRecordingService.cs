using System.Drawing;

namespace CharlieMJ.CaptureStudio.Core.Interfaces;

/// <summary>Controls a local FFmpeg desktop recording session.</summary>
public interface IScreenRecordingService
{
    /// <summary>Starts recording the selected screen rectangle.</summary>
    Task<string> StartAsync(
        Rectangle region,
        int framesPerSecond,
        string quality,
        string outputDirectory,
        string filenamePrefix,
        CancellationToken cancellationToken = default);

    /// <summary>Stops the active recording and returns its output path.</summary>
    Task<string> StopAsync(CancellationToken cancellationToken = default);

    /// <summary>Indicates whether a recording process is currently active.</summary>
    bool IsRecording { get; }
}
