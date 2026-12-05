using System.Drawing;
using CharlieMJ.CaptureStudio.Core.Models;
namespace CharlieMJ.CaptureStudio.Core.Interfaces;
public interface IScreenshotCaptureService
{
    Task<CaptureResult> CaptureVirtualDesktopAsync(string destinationDirectory, CancellationToken cancellationToken = default);
    Task<CaptureResult> CapturePrimaryScreenAsync(string destinationDirectory, CancellationToken cancellationToken = default);
    Task<CaptureResult> CaptureRegionAsync(Rectangle region, string destinationDirectory, CancellationToken cancellationToken = default);
}
