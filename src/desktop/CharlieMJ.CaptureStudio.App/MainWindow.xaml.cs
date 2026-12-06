using System.IO;
using System.Windows;
using System.Windows.Controls;
using CharlieMJ.CaptureStudio.Application.Services;
using CharlieMJ.CaptureStudio.Core.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Win32;

namespace CharlieMJ.CaptureStudio.App;

/// <summary>Main application shell for screenshot capture, screen recording and preferences.</summary>
public partial class MainWindow : Window
{
    private readonly ICaptureWorkflow _captureWorkflow;
    private readonly IScreenshotCaptureService _screenshotCaptureService;
    private readonly IScreenRecordingService _recordingService;
    private readonly ILogger<MainWindow> _logger;
    private CaptureStudioSettings _settings = CaptureStudioSettings.Load();

    public MainWindow(
        ICaptureWorkflow captureWorkflow,
        IScreenshotCaptureService screenshotCaptureService,
        IScreenRecordingService recordingService,
        ILogger<MainWindow> logger)
    {
        InitializeComponent();
        _captureWorkflow = captureWorkflow;
        _screenshotCaptureService = screenshotCaptureService;
        _recordingService = recordingService;
        _logger = logger;
        LoadSettingsIntoForm();
    }

    private async void CaptureDesktop_Click(object sender, RoutedEventArgs e)
    {
        await RunCaptureAsync(async () =>
        {
            var result = await _captureWorkflow.CaptureDesktopAsync(_settings.OutputDirectory, _settings.FilenamePrefix);
            return $"Saved desktop screenshot: {result.FilePath} ({result.Width} × {result.Height})";
        });
    }

    private async void CaptureRegion_Click(object sender, RoutedEventArgs e)
    {
        RegionSelectionWindow selector = new() { Owner = this };
        if (selector.ShowDialog() != true || selector.SelectedRegion is not { } region)
        {
            StatusText.Text = "Area selection cancelled.";
            return;
        }
        await RunCaptureAsync(async () =>
        {
            var result = await _screenshotCaptureService.CaptureRegionAsync(region, _settings.OutputDirectory, filenamePrefix: _settings.FilenamePrefix);
            return $"Saved selected area: {result.FilePath} ({result.Width} × {result.Height})";
        });
    }

    private async void StartRecording_Click(object sender, RoutedEventArgs e)
    {
        if (_recordingService.IsRecording) return;
        RegionSelectionWindow selector = new() { Owner = this };
        if (selector.ShowDialog() != true || selector.SelectedRegion is not { } region)
        {
            StatusText.Text = "Recording area selection cancelled.";
            return;
        }

        try
        {
            StartRecordingButton.IsEnabled = false;
            StatusText.Text = "Starting screen recorder…";
            string output = await _recordingService.StartAsync(
                region, _settings.RecordingFramesPerSecond, _settings.RecordingQuality, _settings.OutputDirectory, _settings.FilenamePrefix);
            StopRecordingButton.IsEnabled = true;
            RecordingIndicator.Text = "● Recording selected area";
            RecordingIndicator.Foreground = System.Windows.Media.Brushes.OrangeRed;
            StatusText.Text = $"Recording started: {output}";
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Could not start selected-area recording.");
            StatusText.Text = $"Recording could not start: {exception.Message}";
            StartRecordingButton.IsEnabled = true;
            MessageBox.Show(this, exception.Message, "Recording error", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private async void StopRecording_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            StopRecordingButton.IsEnabled = false;
            StatusText.Text = "Finishing video file…";
            string output = await _recordingService.StopAsync();
            RecordingIndicator.Text = "● Not recording";
            RecordingIndicator.Foreground = System.Windows.Media.Brushes.LightGray;
            StatusText.Text = $"Recording saved: {output}";
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Could not stop desktop recording cleanly.");
            StatusText.Text = $"Could not finish recording: {exception.Message}";
            MessageBox.Show(this, exception.Message, "Recording error", MessageBoxButton.OK, MessageBoxImage.Error);
        }
        finally { StartRecordingButton.IsEnabled = true; }
    }

    private async Task RunCaptureAsync(Func<Task<string>> operation)
    {
        try
        {
            StatusText.Text = "Capturing…";
            StatusText.Text = await operation();
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Screenshot capture failed.");
            StatusText.Text = $"Capture failed: {exception.Message}";
            MessageBox.Show(this, exception.Message, "Capture failed", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void ShowCaptureTab_Click(object sender, RoutedEventArgs e) => MainTabs.SelectedIndex = 0;
    private void ShowSettingsTab_Click(object sender, RoutedEventArgs e) => MainTabs.SelectedIndex = 1;

    private void BrowseOutputDirectory_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new OpenFolderDialog
        {
            InitialDirectory = Directory.Exists(OutputDirectoryTextBox.Text)
                ? OutputDirectoryTextBox.Text : Environment.GetFolderPath(Environment.SpecialFolder.MyPictures),
            Title = "Choose where Charlie MJ Capture Studio saves media"
        };
        if (dialog.ShowDialog(this) == true)
            OutputDirectoryTextBox.Text = dialog.FolderName;
    }

    private void SaveSettings_Click(object sender, RoutedEventArgs e)
    {
        _settings.OutputDirectory = string.IsNullOrWhiteSpace(OutputDirectoryTextBox.Text)
            ? _settings.OutputDirectory : OutputDirectoryTextBox.Text.Trim();
        _settings.FilenamePrefix = string.IsNullOrWhiteSpace(FilenamePrefixTextBox.Text)
            ? "CharlieMJ" : FilenamePrefixTextBox.Text.Trim();
        _settings.RecordingFramesPerSecond = int.Parse(((ComboBoxItem)FrameRateComboBox.SelectedItem).Tag.ToString()!);
        _settings.RecordingQuality = ((ComboBoxItem)RecordingQualityComboBox.SelectedItem).Tag.ToString()!;
        try
        {
            Directory.CreateDirectory(_settings.OutputDirectory);
            _settings.Save();
            SettingsStatusText.Text = "Settings saved successfully.";
        }
        catch (Exception exception)
        {
            SettingsStatusText.Text = $"Could not save settings: {exception.Message}";
        }
    }

    private void LoadSettingsIntoForm()
    {
        OutputDirectoryTextBox.Text = _settings.OutputDirectory;
        FilenamePrefixTextBox.Text = _settings.FilenamePrefix;
        FrameRateComboBox.SelectedItem = FrameRateComboBox.Items.Cast<ComboBoxItem>()
            .FirstOrDefault(item => item.Tag?.ToString() == _settings.RecordingFramesPerSecond.ToString())
            ?? FrameRateComboBox.Items.Cast<ComboBoxItem>().First(item => item.Tag?.ToString() == "30");
        RecordingQualityComboBox.SelectedItem = RecordingQualityComboBox.Items.Cast<ComboBoxItem>()
            .FirstOrDefault(item => item.Tag?.ToString() == _settings.RecordingQuality)
            ?? RecordingQualityComboBox.Items.Cast<ComboBoxItem>().Last();
    }
}
