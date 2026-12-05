using System.Drawing;
using System.Drawing.Imaging;
using CharlieMJ.CaptureStudio.Core.Interfaces;
using CharlieMJ.CaptureStudio.Core.Models;
namespace CharlieMJ.CaptureStudio.Infrastructure.Capture;

/// <summary>Windows GDI screenshot implementation for primary, virtual and selected regions.</summary>
public sealed class GdiScreenshotCaptureService : IScreenshotCaptureService
{
    /// <inheritdoc />
    public Task<CaptureResult> CaptureVirtualDesktopAsync(string destinationDirectory, CancellationToken cancellationToken = default)
    {
        int left=NativeMethods.GetSystemMetrics(76), top=NativeMethods.GetSystemMetrics(77);
        int width=NativeMethods.GetSystemMetrics(78), height=NativeMethods.GetSystemMetrics(79);
        return CaptureAsync(new Rectangle(left,top,width,height),destinationDirectory,cancellationToken);
    }
    /// <inheritdoc />
    public Task<CaptureResult> CapturePrimaryScreenAsync(string destinationDirectory, CancellationToken cancellationToken = default)
    {
        int width=NativeMethods.GetSystemMetrics(0), height=NativeMethods.GetSystemMetrics(1);
        return CaptureAsync(new Rectangle(0,0,width,height),destinationDirectory,cancellationToken);
    }
    /// <inheritdoc />
    public Task<CaptureResult> CaptureRegionAsync(Rectangle region,string destinationDirectory,CancellationToken cancellationToken=default)
    {
        if(region.Width<2||region.Height<2) throw new ArgumentException("Select a region at least 2 × 2 pixels.",nameof(region));
        return CaptureAsync(region,destinationDirectory,cancellationToken);
    }
    private static Task<CaptureResult> CaptureAsync(Rectangle region,string destinationDirectory,CancellationToken cancellationToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(destinationDirectory);
        if(!OperatingSystem.IsWindows()) throw new PlatformNotSupportedException("Capture is supported only on Windows.");
        cancellationToken.ThrowIfCancellationRequested();
        if(region.Width<=0||region.Height<=0) throw new InvalidOperationException("Windows returned invalid screen dimensions.");
        Directory.CreateDirectory(destinationDirectory);
        string path=Path.Combine(destinationDirectory,$"Capture_{DateTime.Now:yyyyMMdd_HHmmss_fff}.png");
        using var bitmap=new Bitmap(region.Width,region.Height,PixelFormat.Format32bppArgb);
        using(Graphics graphics=Graphics.FromImage(bitmap))
            graphics.CopyFromScreen(region.Left,region.Top,0,0,region.Size,CopyPixelOperation.SourceCopy);
        cancellationToken.ThrowIfCancellationRequested();
        bitmap.Save(path,ImageFormat.Png);
        return Task.FromResult(new CaptureResult(path,region.Width,region.Height,DateTimeOffset.UtcNow));
    }
}
internal static class NativeMethods
{
    [System.Runtime.InteropServices.DllImport("user32.dll")] internal static extern int GetSystemMetrics(int index);
}
