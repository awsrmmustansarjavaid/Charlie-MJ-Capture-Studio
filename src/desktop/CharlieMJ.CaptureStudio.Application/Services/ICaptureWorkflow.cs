using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Application.Services;

/// <summary>
/// Coordinates screenshot capture and destination selection.
/// </summary>
public interface ICaptureWorkflow
{
    /// <summary>
    /// Captures the virtual desktop into the user's Pictures folder.
    /// </summary>
    Task<CaptureResult> CaptureDesktopAsync(CancellationToken cancellationToken = default);
}
