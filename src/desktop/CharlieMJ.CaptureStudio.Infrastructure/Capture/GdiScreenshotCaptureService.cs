using System.Drawing;
using System.Drawing.Imaging;
using CharlieMJ.CaptureStudio.Core.Interfaces;
using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Infrastructure.Capture;

/// <summary>
/// Captures the Windows virtual desktop or a selected rectangle using GDI.
/// The region is supplied in physical desktop coordinates by the selection overlay.
/// </summary>
public sealed class GdiScreenshotCaptureService : IScreenshotCaptureService
{
    /// <inheritdoc />
    public Task<CaptureResult> CaptureVirtualDesktopAsync(
        string destinationDirectory,
        CancellationToken cancellationToken = default,
        string filenamePrefix = "Capture")
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(destinationDirectory);
        cancellationToken.ThrowIfCancellationRequested();

        if (!OperatingSystem.IsWindows())
        {
            throw new PlatformNotSupportedException(
                "Desktop screenshot capture is supported only on Windows.");
        }

        Directory.CreateDirectory(destinationDirectory);

        // Virtual-screen metrics include all connected monitors, including
        // monitors positioned to the left or above the primary display.
        int left = NativeMethods.GetSystemMetrics(NativeMethods.SmXVirtualScreen);
        int top = NativeMethods.GetSystemMetrics(NativeMethods.SmYVirtualScreen);
        int width = NativeMethods.GetSystemMetrics(NativeMethods.SmCxVirtualScreen);
        int height = NativeMethods.GetSystemMetrics(NativeMethods.SmCyVirtualScreen);

        if (width <= 0 || height <= 0)
        {
            throw new InvalidOperationException("Windows returned invalid virtual-screen dimensions.");
        }

        cancellationToken.ThrowIfCancellationRequested();

        string safePrefix = SanitizeFilePrefix(filenamePrefix);
        string fileName = $"{safePrefix}_{DateTime.Now:yyyyMMdd_HHmmss_fff}.png";
        string filePath = Path.Combine(destinationDirectory, fileName);

        using var bitmap = new Bitmap(width, height, PixelFormat.Format32bppArgb);
        using (Graphics graphics = Graphics.FromImage(bitmap))
        {
            graphics.CopyFromScreen(
                left,
                top,
                0,
                0,
                new Size(width, height),
                CopyPixelOperation.SourceCopy);
        }

        cancellationToken.ThrowIfCancellationRequested();
        bitmap.Save(filePath, ImageFormat.Png);

        return Task.FromResult(new CaptureResult(
            filePath,
            width,
            height,
            DateTimeOffset.UtcNow));
    }
    /// <inheritdoc />
    public Task<CaptureResult> CaptureRegionAsync(
        Rectangle region,
        string destinationDirectory,
        CancellationToken cancellationToken = default,
        string filenamePrefix = "Selected_Area")
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(destinationDirectory);
        cancellationToken.ThrowIfCancellationRequested();
        if (!OperatingSystem.IsWindows())
            throw new PlatformNotSupportedException("Region capture is supported only on Windows.");
        if (region.Width < 2 || region.Height < 2)
            throw new ArgumentOutOfRangeException(nameof(region), "The selected region is too small.");

        Directory.CreateDirectory(destinationDirectory);
        string filePath = Path.Combine(destinationDirectory, $"{SanitizeFilePrefix(filenamePrefix)}_{DateTime.Now:yyyyMMdd_HHmmss_fff}.png");
        using var bitmap = new Bitmap(region.Width, region.Height, PixelFormat.Format32bppArgb);
        using (Graphics graphics = Graphics.FromImage(bitmap))
        {
            graphics.CopyFromScreen(region.Left, region.Top, 0, 0,
                new Size(region.Width, region.Height), CopyPixelOperation.SourceCopy);
        }
        cancellationToken.ThrowIfCancellationRequested();
        bitmap.Save(filePath, ImageFormat.Png);
        return Task.FromResult(new CaptureResult(filePath, region.Width, region.Height, DateTimeOffset.UtcNow));
    }

    private static string SanitizeFilePrefix(string value)
    {
        string prefix = string.IsNullOrWhiteSpace(value) ? "Capture" : value.Trim();
        foreach (char invalid in Path.GetInvalidFileNameChars()) prefix = prefix.Replace(invalid, '_');
        return prefix.Length > 48 ? prefix[..48] : prefix;
    }
}

/// <summary>
/// Native Windows metrics used to determine virtual desktop geometry.
/// </summary>
internal static class NativeMethods
{
    internal const int SmXVirtualScreen = 76;
    internal const int SmYVirtualScreen = 77;
    internal const int SmCxVirtualScreen = 78;
    internal const int SmCyVirtualScreen = 79;

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    internal static extern int GetSystemMetrics(int index);
}
