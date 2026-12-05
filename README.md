# Charlie MJ Capture Studio

A local-first Windows capture application with a companion Chrome extension.

**Initial implementation:** WPF desktop shell, Windows screenshot capture, local capture history metadata, Chrome visible-tab capture, and a Native Messaging host foundation.

> This repository is an actively developed foundation, not a claim that every planned editor or recording feature is already implemented. See [ROADMAP.md](docs/ROADMAP.md).

## Product principles

- Local-first: screenshots and recordings remain on the user's device.
- No OCR, text recognition, or image-to-text processing.
- No mandatory account or cloud service.
- Modular architecture with documented public APIs.
- Browser and desktop components can operate independently where supported.

## Repository layout

```text
src/
  desktop/
    CharlieMJ.CaptureStudio.Core/
    CharlieMJ.CaptureStudio.Application/
    CharlieMJ.CaptureStudio.Infrastructure/
    CharlieMJ.CaptureStudio.App/
    CharlieMJ.CaptureStudio.NativeHost/
  extension/chrome/
docs/
installer/windows/
tests/
assets/
└── program/                 # Windows application icon and logo exports
src/extension/chrome/assets/icons/  # Chrome extension icons (packaged with extension)
branding/logo/                         # Editable brand source files
```

## Requirements

- Windows 10 version 1903 or later; Windows 11 recommended.
- .NET 10 SDK.
- Visual Studio 2026 or a compatible .NET 10 SDK installation.
- Google Chrome for extension development.
- Git.

## Build the Windows solution

From the repository root:

```powershell
dotnet restore .\CharlieMJ.CaptureStudio.sln
dotnet build .\CharlieMJ.CaptureStudio.sln -c Release
dotnet test .\CharlieMJ.CaptureStudio.sln -c Release
```

Run the WPF application:

```powershell
dotnet run --project .\src\desktop\CharlieMJ.CaptureStudio.App\CharlieMJ.CaptureStudio.App.csproj
```

## Load the Chrome extension

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose `src/extension/chrome`.
5. Pin the extension to the toolbar.

The current extension supports visible-tab screenshots. Full-page stitching and desktop-to-extension handoff are tracked in the roadmap.

## Native Messaging

The Native Messaging host is a separate executable. Chrome requires a registered host manifest whose `allowed_origins` contains the exact extension ID. See `docs/NATIVE-MESSAGING.md` before enabling the integration.

## Privacy and permissions

The extension requests `activeTab`, `downloads`, and `storage`. The desktop application does not upload captured content. Captures are written to the user's Pictures folder by default, under `Charlie MJ Capture Studio`.

## GitHub Actions

The repository has one workflow file: `.github/workflows/desktop-ci.yml`.
It uses one `windows-latest` runner and one job to validate the Chrome
extension, restore/build/test the .NET solution, publish the Windows app,
and upload the published output as a workflow artifact.

## Branding assets

- `assets/program/`: Windows application ICO and PNG/SVG logo exports.
- `src/extension/chrome/assets/icons/`: Chrome extension icons in 16, 32, 48 and 128px sizes.
- `branding/logo/`: editable master branding source files.

## Code quality

- Nullable reference types enabled.
- Implicit usings enabled.
- XML documentation enabled for public APIs.
- Treat warnings as errors in CI after the first stabilization pass.
- Keep UI code-behind limited to view-specific behavior.
- Put business logic in Application and Infrastructure services.

## License

This project currently uses the MIT License. Review third-party dependency licenses before distributing a bundled installer or FFmpeg build.


## Downloadable Windows and Chrome packages

The single GitHub Actions workflow produces three distributable files in one workflow artifact:

- `CharlieMJ-CaptureStudio-Setup.exe` — Windows x64 installer with Start Menu shortcut and uninstaller.
- `CharlieMJ-CaptureStudio-Portable.exe` — self-contained Windows x64 portable executable.
- `Charlie-MJ-Capture-Studio-Chrome-Extension.zip` — installable Chrome extension package.

To download them: open **GitHub → Actions → latest successful run → Artifacts** and download `Charlie-MJ-Capture-Studio-Windows-and-Chrome`.

### Install the Windows application

Run `CharlieMJ-CaptureStudio-Setup.exe` and follow the setup wizard. The portable executable can instead be run directly on Windows x64.

### Install the Chrome extension

1. Extract `Charlie-MJ-Capture-Studio-Chrome-Extension.zip` to a permanent folder.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the extracted folder containing `manifest.json`.

The extension currently supports visible-tab PNG screenshots. Screen recording, full-page stitching, native messaging handoff, and the planned editing/PDF features are not implemented in this initial build. The desktop app currently provides full virtual-desktop screenshots; it is not yet a complete screen recorder or image/video/PDF editor.


## Current working capture features (v1.0)

### Chrome extension

- **Visible** captures the current tab viewport.
- **Entire page** scrolls through the active page, captures viewport tiles, and stitches them into one PNG. Chrome limits capture frequency, so this mode waits between frames. Very large pages may exceed the browser canvas memory limit; protected browser pages (`chrome://`, Chrome Web Store, and some PDF viewers) cannot be captured.
- **Custom region** opens a selection page for drag-to-select cropping of the current viewport.
- Settings let you choose a subfolder under Chrome's configured Downloads folder. Browsers do not allow an extension to silently choose an arbitrary absolute Windows path; change the root Downloads location in Chrome Settings.
- Capture history lists recent downloads and can reveal a file in Chrome Downloads.

Install: extract the extension ZIP, visit `chrome://extensions`, enable Developer mode, select **Load unpacked**, and choose the extracted folder containing `manifest.json`.

### Windows application

- **Visible screen** captures the primary display.
- **Entire desktop** captures all connected monitors in the virtual desktop, including monitors arranged left or above the primary display.
- **Custom region** opens a dimmed full-screen selector; drag to select a rectangle.
- Settings persist the screenshot destination folder under the current Windows user profile. Capture history is also stored per user.

### Build and release

The repository has one workflow at `.github/workflows/desktop-ci.yml`. A successful run uploads one artifact containing:

- `CharlieMJ-CaptureStudio-Setup.exe` — Inno Setup installer.
- `CharlieMJ-CaptureStudio-Portable.exe` — self-contained Windows x64 app.
- `Charlie-MJ-Capture-Studio-Chrome-Extension.zip` — Chrome extension.

The WPF application currently provides screenshot capture and its settings/history. Screen/window recording, full-page browser video recording, image annotation/editor, and PDF editing/export are not implemented in this release. They should not be treated as available until separately implemented and tested.

## Capture mode behavior

The Chrome extension provides three screenshot modes:

- **Visible** captures the current browser viewport.
- **Entire page** scrolls through the page and stitches overlapping viewport screenshots into one full-page image.
- **Custom** lets you drag-select a rectangle on the current viewport. The selected horizontal region is then captured from the selection's top edge down to the bottom of the webpage, with automatic scrolling and stitching. This also works when the source page was already scrolled before opening the selector.

The extension restores the source page's original scroll position after a successful or failed scrolling capture. Some restricted Chrome pages (including `chrome://` pages and the Chrome Web Store) cannot be captured by extensions. Very large pages can exceed browser canvas limits.
