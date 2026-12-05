using CharlieMJ.CaptureStudio.Core.Interfaces;
using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Application.Services;

/// <inheritdoc />
public sealed class CaptureWorkflow(IScreenshotCaptureService screenshotCaptureService)
    : ICaptureWorkflow
{
    private readonly IScreenshotCaptureService _screenshotCaptureService = screenshotCaptureService;

    /// <inheritdoc />
    public Task<CaptureResult> CaptureDesktopAsync(string? destinationDirectory = null, string filenamePrefix = "Capture", CancellationToken cancellationToken = default)
    {
        // Keep user media outside the application installation directory.
        string picturesDirectory = Environment.GetFolderPath(Environment.SpecialFolder.MyPictures);
        string captureDirectory = destinationDirectory ?? Path.Combine(picturesDirectory, "Charlie MJ Capture Studio");

        return _screenshotCaptureService.CaptureVirtualDesktopAsync(captureDirectory, cancellationToken, filenamePrefix);
    }
}
