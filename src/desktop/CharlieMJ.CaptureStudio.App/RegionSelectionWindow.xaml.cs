using System.Drawing;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using WpfPoint = System.Windows.Point;

namespace CharlieMJ.CaptureStudio.App;

/// <summary>Transparent full-desktop overlay that returns a user-drawn rectangle.</summary>
public partial class RegionSelectionWindow : Window
{
    private WpfPoint _startPoint;
    private bool _isSelecting;

    public Rectangle? SelectedRegion { get; private set; }

    public RegionSelectionWindow()
    {
        InitializeComponent();
        Left = SystemParameters.VirtualScreenLeft;
        Top = SystemParameters.VirtualScreenTop;
        Width = SystemParameters.VirtualScreenWidth;
        Height = SystemParameters.VirtualScreenHeight;
        SelectionCanvas.Width = Width;
        SelectionCanvas.Height = Height;
        Loaded += (_, _) =>
        {
            Activate();
            Focus();
            Keyboard.Focus(this);
        };
    }

    private void Window_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
    {
        Focus();
        _startPoint = e.GetPosition(SelectionCanvas);
        _isSelecting = true;
        SelectionRectangle.Visibility = Visibility.Visible;
        CaptureMouse();
        UpdateSelection(e.GetPosition(SelectionCanvas));
    }

    private void Window_MouseMove(object sender, MouseEventArgs e)
    {
        if (_isSelecting) UpdateSelection(e.GetPosition(SelectionCanvas));
    }

    private void Window_MouseLeftButtonUp(object sender, MouseButtonEventArgs e)
    {
        if (!_isSelecting) return;
        UpdateSelection(e.GetPosition(SelectionCanvas));
        _isSelecting = false;
        ReleaseMouseCapture();

        WpfPoint screenStart = PointToScreen(_startPoint);
        WpfPoint screenEnd = PointToScreen(e.GetPosition(SelectionCanvas));
        int left = (int)Math.Round(Math.Min(screenStart.X, screenEnd.X));
        int top = (int)Math.Round(Math.Min(screenStart.Y, screenEnd.Y));
        int width = (int)Math.Round(Math.Abs(screenEnd.X - screenStart.X));
        int height = (int)Math.Round(Math.Abs(screenEnd.Y - screenStart.Y));
        if (width >= 8 && height >= 8) SelectedRegion = new Rectangle(left, top, width, height);
        DialogResult = SelectedRegion is not null;
    }

    private void UpdateSelection(WpfPoint current)
    {
        double left = Math.Min(_startPoint.X, current.X);
        double top = Math.Min(_startPoint.Y, current.Y);
        SelectionRectangle.Width = Math.Abs(current.X - _startPoint.X);
        SelectionRectangle.Height = Math.Abs(current.Y - _startPoint.Y);
        Canvas.SetLeft(SelectionRectangle, left);
        Canvas.SetTop(SelectionRectangle, top);
    }

    private void Window_KeyDown(object sender, KeyEventArgs e)
    {
        if (e.Key == Key.Escape)
        {
            e.Handled = true;
            SelectedRegion = null;
            if (IsMouseCaptured) ReleaseMouseCapture();
            DialogResult = false;
        }
    }
}
