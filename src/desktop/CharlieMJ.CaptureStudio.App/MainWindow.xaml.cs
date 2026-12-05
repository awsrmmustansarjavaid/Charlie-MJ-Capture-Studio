using System.IO;
using System.Text.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;
using Path = System.IO.Path;
using DrawingRectangle = System.Drawing.Rectangle;
using CharlieMJ.CaptureStudio.Core.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.Win32;

namespace CharlieMJ.CaptureStudio.App;
public partial class MainWindow : Window
{
    private readonly IScreenshotCaptureService _capture;
    private readonly ILogger<MainWindow> _logger;
    private readonly string _settingsFile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),"CharlieMJ","CaptureStudio","settings.json");
    private readonly string _historyFile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),"CharlieMJ","CaptureStudio","history.json");
    private sealed record Settings(string SaveFolder);
    public MainWindow(IScreenshotCaptureService capture,ILogger<MainWindow> logger){InitializeComponent();_capture=capture;_logger=logger;LoadSettings();LoadHistory();}
    private string Destination=>string.IsNullOrWhiteSpace(SaveFolderText.Text)?Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyPictures),"Charlie MJ Capture Studio"):SaveFolderText.Text;
    private void LoadSettings(){try{if(File.Exists(_settingsFile)){var s=JsonSerializer.Deserialize<Settings>(File.ReadAllText(_settingsFile));SaveFolderText.Text=s?.SaveFolder??DefaultFolder();}else SaveFolderText.Text=DefaultFolder();}catch{SaveFolderText.Text=DefaultFolder();}}
    private string DefaultFolder()=>Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyPictures),"Charlie MJ Capture Studio");
    private void LoadHistory(){try{if(File.Exists(_historyFile)){var items=JsonSerializer.Deserialize<List<string>>(File.ReadAllText(_historyFile))??new();HistoryList.ItemsSource=items;}}catch(Exception ex){_logger.LogWarning(ex,"Could not load capture history.");}}
    private async void CaptureVisible_Click(object sender,RoutedEventArgs e)=>await CaptureWithWindowHiddenAsync(()=>_capture.CapturePrimaryScreenAsync(Destination));
    private async void CaptureEntire_Click(object sender,RoutedEventArgs e)=>await CaptureWithWindowHiddenAsync(()=>_capture.CaptureVirtualDesktopAsync(Destination));
    private async Task CaptureWithWindowHiddenAsync(Func<Task<CharlieMJ.CaptureStudio.Core.Models.CaptureResult>> action){Hide();await Task.Delay(250);try{await RunCaptureAsync(action);}finally{Show();Activate();}}
    private async void CaptureCustom_Click(object sender,RoutedEventArgs e){Hide();await Task.Delay(250);try{var rect=await RegionSelector.SelectAsync();if(rect is null){StatusText.Text="Selection cancelled.";return;}await RunCaptureAsync(()=>_capture.CaptureRegionAsync(rect.Value,Destination));}finally{Show();Activate();}}
    private async Task RunCaptureAsync(Func<Task<CharlieMJ.CaptureStudio.Core.Models.CaptureResult>> action){try{StatusText.Text="Capturing…";var result=await action();StatusText.Text=$"Saved: {result.FilePath} ({result.Width} × {result.Height})";var list=File.Exists(_historyFile)?JsonSerializer.Deserialize<List<string>>(File.ReadAllText(_historyFile))??new():new List<string>();list.Insert(0,result.FilePath);Directory.CreateDirectory(Path.GetDirectoryName(_historyFile)!);File.WriteAllText(_historyFile,JsonSerializer.Serialize(list.Take(100)));HistoryList.ItemsSource=list;}catch(Exception ex){_logger.LogError(ex,"Capture failed");StatusText.Text=$"Capture failed: {ex.Message}";MessageBox.Show(this,ex.Message,"Capture failed",MessageBoxButton.OK,MessageBoxImage.Error);}}
    private void BrowseFolder_Click(object sender,RoutedEventArgs e){var dialog=new OpenFolderDialog{Title="Choose screenshot save location",InitialDirectory=Directory.Exists(SaveFolderText.Text)?SaveFolderText.Text:Environment.GetFolderPath(Environment.SpecialFolder.MyPictures),Multiselect=false};if(dialog.ShowDialog(this)==true)SaveFolderText.Text=dialog.FolderName;}
    private void SaveSettings_Click(object sender,RoutedEventArgs e){try{Directory.CreateDirectory(Destination);Directory.CreateDirectory(Path.GetDirectoryName(_settingsFile)!);File.WriteAllText(_settingsFile,JsonSerializer.Serialize(new Settings(Destination)));StatusText.Text="Settings saved. New captures will use this folder.";}catch(Exception ex){MessageBox.Show(this,ex.Message,"Settings error",MessageBoxButton.OK,MessageBoxImage.Error);}}
}

internal sealed class RegionSelector:Window
{
    private readonly Canvas _canvas=new();private readonly Rectangle _rect=new(){Stroke=Brushes.DeepSkyBlue,StrokeThickness=2,Fill=new SolidColorBrush(Color.FromArgb(55,0,180,255))};private Point? _start;private Point _end;
    private RegionSelector(){WindowStyle=WindowStyle.None;ResizeMode=ResizeMode.NoResize;AllowsTransparency=true;Background=new SolidColorBrush(Color.FromArgb(85,0,0,0));Topmost=true;Cursor=Cursors.Cross;ShowInTaskbar=false;Left=SystemParameters.VirtualScreenLeft;Top=SystemParameters.VirtualScreenTop;Width=SystemParameters.VirtualScreenWidth;Height=SystemParameters.VirtualScreenHeight;_canvas.Children.Add(_rect);Content=_canvas;_canvas.MouseLeftButtonDown+=Down;_canvas.MouseMove+=Move;_canvas.MouseLeftButtonUp+=Up;KeyDown+=(_,e)=>{if(e.Key==Key.Escape)DialogResult=false;};}
    public static Task<DrawingRectangle?> SelectAsync(){var selector=new RegionSelector();bool? result=selector.ShowDialog();return Task.FromResult(result==true?selector.GetRectangle():null);}
    private void Down(object sender,MouseButtonEventArgs e){_start=e.GetPosition(_canvas);_end=_start.Value;_rect.Visibility=Visibility.Visible;_canvas.CaptureMouse();UpdateRect();}
    private void Move(object sender,MouseEventArgs e){if(_start is null||e.LeftButton!=MouseButtonState.Pressed)return;_end=e.GetPosition(_canvas);UpdateRect();}
    private void Up(object sender,MouseButtonEventArgs e){if(_start is null)return;_end=e.GetPosition(_canvas);_canvas.ReleaseMouseCapture();UpdateRect();DialogResult=true;}
    private void UpdateRect(){double x=Math.Min(_start!.Value.X,_end.X),y=Math.Min(_start.Value.Y,_end.Y);_rect.Width=Math.Abs(_end.X-_start.Value.X);_rect.Height=Math.Abs(_end.Y-_start.Value.Y);Canvas.SetLeft(_rect,x);Canvas.SetTop(_rect,y);}
    private DrawingRectangle? GetRectangle(){if(_start is null)return null;int x=(int)Math.Round(Math.Min(_start.Value.X,_end.X)+Left),y=(int)Math.Round(Math.Min(_start.Value.Y,_end.Y)+Top),w=(int)Math.Round(Math.Abs(_end.X-_start.Value.X)),h=(int)Math.Round(Math.Abs(_end.Y-_start.Value.Y));return w>2&&h>2?new DrawingRectangle(x,y,w,h):null;}
}
