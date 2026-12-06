using System.IO;
using System.Text.Json;

namespace CharlieMJ.CaptureStudio.App;

/// <summary>Local user preferences for capture, recording and output storage.</summary>
public sealed class CaptureStudioSettings
{
    public string OutputDirectory { get; set; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.MyPictures), "Charlie MJ Capture Studio");
    public string FilenamePrefix { get; set; } = "CharlieMJ";
    public int RecordingFramesPerSecond { get; set; } = 30;
    public string RecordingQuality { get; set; } = "high";

    private static string SettingsPath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "CharlieMJ", "CaptureStudio", "settings.json");

    public static CaptureStudioSettings Load()
    {
        try
        {
            if (File.Exists(SettingsPath))
                return JsonSerializer.Deserialize<CaptureStudioSettings>(File.ReadAllText(SettingsPath)) ?? new();
        }
        catch (JsonException) { /* Recover with defaults if the settings file is damaged. */ }
        catch (IOException) { /* Recover with defaults if the settings file is unavailable. */ }
        return new CaptureStudioSettings();
    }

    public void Save()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath)!);
        File.WriteAllText(SettingsPath, JsonSerializer.Serialize(this, new JsonSerializerOptions { WriteIndented = true }));
    }
}
