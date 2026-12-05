using System.Windows;
using CharlieMJ.CaptureStudio.Application.Services;
using CharlieMJ.CaptureStudio.Core.Interfaces;
using CharlieMJ.CaptureStudio.Infrastructure.Capture;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace CharlieMJ.CaptureStudio.App;

/// <summary>
/// WPF application entry point and dependency-injection composition root.
/// </summary>
public partial class App : System.Windows.Application
{
    private readonly IHost _host;

    public App()
    {
        _host = Host.CreateDefaultBuilder()
            .ConfigureServices(services =>
            {
                services.AddSingleton<IScreenshotCaptureService, GdiScreenshotCaptureService>();
                services.AddSingleton<IScreenRecordingService, FfmpegScreenRecordingService>();
                services.AddSingleton<ICaptureWorkflow, CaptureWorkflow>();
                services.AddSingleton<MainWindow>();
            })
            .Build();
    }

    protected override async void OnStartup(StartupEventArgs e)
    {
        await _host.StartAsync();
        MainWindow = _host.Services.GetRequiredService<MainWindow>();
        MainWindow.Show();
        base.OnStartup(e);
    }

    protected override async void OnExit(ExitEventArgs e)
    {
        await _host.StopAsync();
        _host.Dispose();
        base.OnExit(e);
    }
}
