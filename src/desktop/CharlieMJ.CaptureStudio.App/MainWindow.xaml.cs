using System.Windows;
using CharlieMJ.CaptureStudio.Application.Services;
using Microsoft.Extensions.Logging;

namespace CharlieMJ.CaptureStudio.App;

/// <summary>
/// Main application shell. Capture workflows are delegated to Application services.
/// </summary>
public partial class MainWindow : Window
{
    private readonly ICaptureWorkflow _captureWorkflow;
    private readonly ILogger<MainWindow> _logger;

    public MainWindow(
        ICaptureWorkflow captureWorkflow,
        ILogger<MainWindow> logger)
    {
        InitializeComponent();
        _captureWorkflow = captureWorkflow;
        _logger = logger;
    }

    private async void CaptureDesktop_Click(object sender, RoutedEventArgs e)
    {
        StatusText.Text = "Capturing desktop…";

        try
        {
            // Disable repeated clicks while the current capture is running.
            if (sender is System.Windows.Controls.Button button)
            {
                button.IsEnabled = false;
                try
                {
                    var result = await _captureWorkflow.CaptureDesktopAsync();
                    StatusText.Text =
                        $"Saved: {result.FilePath} ({result.Width} × {result.Height})";
                }
                finally
                {
                    button.IsEnabled = true;
                }
            }
        }
        catch (Exception exception)
        {
            _logger.LogError(exception, "Desktop screenshot capture failed.");
            StatusText.Text = $"Capture failed: {exception.Message}";
            MessageBox.Show(
                this,
                exception.Message,
                "Capture failed",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
        }
    }
}
