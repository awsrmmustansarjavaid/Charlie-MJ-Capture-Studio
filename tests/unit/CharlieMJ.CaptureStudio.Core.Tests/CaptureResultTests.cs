using Xunit;
using CharlieMJ.CaptureStudio.Core.Models;

namespace CharlieMJ.CaptureStudio.Core.Tests;

public sealed class CaptureResultTests
{
    [Fact]
    public void CaptureResult_PreservesProvidedMetadata()
    {
        var capturedAt = DateTimeOffset.UtcNow;
        var result = new CaptureResult(@"C:\Captures\image.png", 1920, 1080, capturedAt);

        Assert.Equal(1920, result.Width);
        Assert.Equal(1080, result.Height);
        Assert.Equal(capturedAt, result.CapturedAtUtc);
    }
}
