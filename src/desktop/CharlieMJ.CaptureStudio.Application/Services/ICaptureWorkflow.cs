using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Application.Services;

/// <summary>
/// Coordinates screenshot capture and destination selection.
/// </summary>
public interface ICaptureWorkflow
{
    /// <summary>
    /// Captures the virtual desktop into the supplied destination or the user's Pictures folder.
    /// </summary>
    Task<CaptureResult> CaptureDesktopAsync(string? destinationDirectory = null, string filenamePrefix = "Capture", CancellationToken cancellationToken = default);
}
