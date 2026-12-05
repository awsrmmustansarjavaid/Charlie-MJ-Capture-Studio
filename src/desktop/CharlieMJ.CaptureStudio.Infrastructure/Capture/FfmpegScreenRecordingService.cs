using System.Diagnostics;
using CharlieMJ.CaptureStudio.Core.Interfaces;

namespace CharlieMJ.CaptureStudio.Infrastructure.Capture;

/// <summary>
/// Records a selected desktop rectangle through the FFmpeg executable shipped
/// beside the application. No media is uploaded or sent to a remote service.
/// </summary>
public sealed class FfmpegScreenRecordingService : IScreenRecordingService, IDisposable
{
    private readonly SemaphoreSlim _gate = new(1, 1);
    private Process? _process;
    private string? _outputPath;

    /// <summary>Gets whether an FFmpeg recording process is currently active.</summary>
    public bool IsRecording => _process is { HasExited: false };

    /// <summary>Starts recording the specified desktop rectangle to an MP4 file.</summary>
    /// <param name="region">Desktop rectangle to record.</param>
    /// <param name="framesPerSecond">Requested recording frame rate.</param>
    /// <param name="quality">Recording quality preset, such as high or standard.</param>
    /// <param name="outputDirectory">Directory in which the recording is saved.</param>
    /// <param name="filenamePrefix">Prefix used for the generated filename.</param>
    /// <param name="cancellationToken">Token used to cancel startup.</param>
    /// <returns>The full path of the recording file.</returns>
    public async Task<string> StartAsync(
        System.Drawing.Rectangle region,
        int framesPerSecond,
        string quality,
        string outputDirectory,
        string filenamePrefix,
        CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            if (IsRecording) throw new InvalidOperationException("A recording is already running.");
            if (region.Width < 2 || region.Height < 2) throw new ArgumentOutOfRangeException(nameof(region));
            if (framesPerSecond is < 10 or > 60) throw new ArgumentOutOfRangeException(nameof(framesPerSecond));

            string ffmpegPath = Path.Combine(AppContext.BaseDirectory, "ffmpeg.exe");
            if (!File.Exists(ffmpegPath))
                throw new FileNotFoundException("FFmpeg is missing. Reinstall the application using the complete Windows package.", ffmpegPath);

            Directory.CreateDirectory(outputDirectory);
            string safePrefix = string.IsNullOrWhiteSpace(filenamePrefix) ? "CharlieMJ" : filenamePrefix.Trim();
            foreach (char invalid in Path.GetInvalidFileNameChars()) safePrefix = safePrefix.Replace(invalid, '_');
            if (safePrefix.Length > 48) safePrefix = safePrefix[..48];
            _outputPath = Path.Combine(outputDirectory, $"{safePrefix}_Recording_{DateTime.Now:yyyyMMdd_HHmmss}.mp4");
            int crf = string.Equals(quality, "high", StringComparison.OrdinalIgnoreCase) ? 20 : 27;

            var startInfo = new ProcessStartInfo
            {
                FileName = ffmpegPath,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardInput = true,
                RedirectStandardError = true
            };
            string[] arguments = [
                "-hide_banner", "-loglevel", "error", "-f", "gdigrab",
                "-framerate", framesPerSecond.ToString(),
                "-offset_x", region.Left.ToString(), "-offset_y", region.Top.ToString(),
                "-video_size", $"{region.Width}x{region.Height}", "-i", "desktop",
                "-an", "-c:v", "libx264", "-preset", "ultrafast", "-crf", crf.ToString(),
                "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-y", _outputPath
            ];
            foreach (string argument in arguments) startInfo.ArgumentList.Add(argument);

            _process = new Process { StartInfo = startInfo, EnableRaisingEvents = true };
            _process.ErrorDataReceived += (_, _) => { };
            if (!_process.Start()) throw new InvalidOperationException("FFmpeg did not start.");
            _process.BeginErrorReadLine();
            await Task.Delay(500, cancellationToken);
            if (_process.HasExited)
                throw new InvalidOperationException("FFmpeg exited before recording started. Check display capture permissions and the selected region.");
            return _outputPath;
        }
        catch
        {
            _process?.Dispose();
            _process = null;
            _outputPath = null;
            throw;
        }
        finally { _gate.Release(); }
    }

    /// <summary>Stops the active recording and returns the completed MP4 file path.</summary>
    /// <param name="cancellationToken">Token used to cancel the stop operation.</param>
    /// <returns>The full path of the completed recording.</returns>
    public async Task<string> StopAsync(CancellationToken cancellationToken = default)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            if (_process is null) throw new InvalidOperationException("There is no active recording.");
            Process process = _process;
            string path = _outputPath!;
            if (!process.HasExited)
            {
                await process.StandardInput.WriteLineAsync("q");
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                timeout.CancelAfter(TimeSpan.FromSeconds(15));
                try { await process.WaitForExitAsync(timeout.Token); }
                catch (OperationCanceledException)
                {
                    process.Kill(entireProcessTree: true);
                    throw new TimeoutException("FFmpeg did not stop cleanly within 15 seconds.");
                }
            }
            _process = null;
            _outputPath = null;
            process.Dispose();
            if (!File.Exists(path) || new FileInfo(path).Length == 0)
                throw new IOException("The recording file was not created successfully.");
            return path;
        }
        finally { _gate.Release(); }
    }

    /// <summary>Stops any active FFmpeg process and releases its resources.</summary>
    public void Dispose()
    {
        if (_process is { HasExited: false })
        {
            try { _process.Kill(entireProcessTree: true); } catch { /* Best-effort shutdown. */ }
        }
        _process?.Dispose();
        _gate.Dispose();
    }
}
