using CharlieMJ.CaptureStudio.Core.Models;
using System.Drawing;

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
    /// <param name="filenamePrefix">Prefix used when generating the output filename.</param>
    Task<CaptureResult> CaptureVirtualDesktopAsync(
        string destinationDirectory,
        CancellationToken cancellationToken = default,
        string filenamePrefix = "Capture");

    /// <summary>Captures a selected screen rectangle and saves it as PNG.</summary>
    Task<CaptureResult> CaptureRegionAsync(
        Rectangle region,
        string destinationDirectory,
        CancellationToken cancellationToken = default,
        string filenamePrefix = "Selected_Area");
}
