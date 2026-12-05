using System.Drawing;
using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Core.Interfaces;

/// <summary>Provides screenshot capture operations for the Windows desktop.</summary>
public interface IScreenshotCaptureService
{
    /// <summary>Captures every monitor in the Windows virtual desktop.</summary>
    /// <param name="destinationDirectory">Directory where the PNG file is saved.</param>
    /// <param name="cancellationToken">Token used to cancel the capture.</param>
    /// <returns>Metadata for the saved screenshot.</returns>
    Task<CaptureResult> CaptureVirtualDesktopAsync(
        string destinationDirectory,
        CancellationToken cancellationToken = default);

    /// <summary>Captures the primary Windows display.</summary>
    /// <param name="destinationDirectory">Directory where the PNG file is saved.</param>
    /// <param name="cancellationToken">Token used to cancel the capture.</param>
    /// <returns>Metadata for the saved screenshot.</returns>
    Task<CaptureResult> CapturePrimaryScreenAsync(
        string destinationDirectory,
        CancellationToken cancellationToken = default);

    /// <summary>Captures a rectangular region of the virtual desktop.</summary>
    /// <param name="region">Screen coordinates and dimensions of the selected region.</param>
    /// <param name="destinationDirectory">Directory where the PNG file is saved.</param>
    /// <param name="cancellationToken">Token used to cancel the capture.</param>
    /// <returns>Metadata for the saved screenshot.</returns>
    Task<CaptureResult> CaptureRegionAsync(
        Rectangle region,
        string destinationDirectory,
        CancellationToken cancellationToken = default);
}
