using CharlieMJ.CaptureStudio.Core.Interfaces;
using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Application.Services;

/// <inheritdoc />
public sealed class CaptureWorkflow(IScreenshotCaptureService screenshotCaptureService)
    : ICaptureWorkflow
{
    private readonly IScreenshotCaptureService _screenshotCaptureService = screenshotCaptureService;

    /// <inheritdoc />
    public Task<CaptureResult> CaptureDesktopAsync(CancellationToken cancellationToken = default)
    {
        // Keep user media outside the application installation directory.
        string picturesDirectory = Environment.GetFolderPath(Environment.SpecialFolder.MyPictures);
        string captureDirectory = Path.Combine(picturesDirectory, "Charlie MJ Capture Studio");

        return _screenshotCaptureService.CaptureVirtualDesktopAsync(
            captureDirectory,
            cancellationToken);
    }
}
