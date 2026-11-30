using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Core.Interfaces;

/// <summary>
/// Provides operating-system screenshot capture operations.
/// </summary>
public interface IScreenshotCaptureService
{
    /// <summary>
    /// Captures the complete virtual desktop and saves it as a PNG file.
    /// </summary>
    /// <param name="destinationDirectory">Directory in which the PNG is created.</param>
    /// <param name="cancellationToken">Token used to cancel the operation.</param>
    Task<CaptureResult> CaptureVirtualDesktopAsync(
        string destinationDirectory,
        CancellationToken cancellationToken = default);
}
