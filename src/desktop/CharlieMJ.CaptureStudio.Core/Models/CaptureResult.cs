namespace CharlieMJ.CaptureStudio.Core.Models;

/// <summary>
/// Describes a screenshot saved by Capture Studio.
/// </summary>
/// <param name="FilePath">Absolute path to the image file.</param>
/// <param name="Width">Image width in pixels.</param>
/// <param name="Height">Image height in pixels.</param>
/// <param name="CapturedAtUtc">Capture timestamp in UTC.</param>
public sealed record CaptureResult(
    string FilePath,
    int Width,
    int Height,
    DateTimeOffset CapturedAtUtc);
