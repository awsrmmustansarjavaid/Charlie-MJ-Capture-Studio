# Charlie MJ Capture Studio

**A local-first Windows capture application with a companion Chrome extension.**

The repository contains a .NET 10 WPF desktop application, a Manifest V3 Chrome extension, a Native Messaging host foundation, Windows installer configuration, automated tests and one GitHub Actions workflow for Windows and Chrome deliverables.

> This is an actively developed product. The implementation status is documented in [docs/ROADMAP.md](docs/ROADMAP.md); planned modules are not represented as completed features.

## Product principles

- **Local-first:** captures are saved on the user's device.
- **No OCR or text extraction:** OCR, image-to-text processing, searchable screenshot indexing and related dependencies are intentionally excluded.
- **Privacy-conscious:** no mandatory account, cloud upload or background recording.
- **Modular:** desktop, extension, shared protocol and documentation have separate responsibilities.
- **User initiated:** recording starts only after an explicit user action and can be stopped by the user.

## Current functionality

### Windows application

- Full virtual-desktop PNG screenshots across connected displays.
- Drag-to-select rectangular screenshot capture.
- Drag-to-select desktop video recording to MP4 through the bundled FFmpeg engine.
- Settings page for output folder, filename prefix, frame rate and recording quality.

### Chrome extension

- Visible viewport, full-page scroll-and-stitch, selected webpage-area, all-tab and URL-list screenshots.
- Custom caption footer rendered into screenshot images.
- Dedicated options page for caption, filename prefix, PNG/JPEG format, image quality, recording frame rate and video quality.
- Browser-tab, selected webpage-area, screen and window recording to WebM.
- Chrome Downloads integration and local-only processing.

Chrome restrictions apply to protected pages, browser-internal URLs and some PDF interfaces. Full-page stitching may require review on pages with sticky headers, lazy loading, dynamic content or very large dimensions. Chrome recordings are video-only in this release. The Windows recorder currently records selected desktop video without microphone or system audio.

### Planned or partial modules

Image editing, PDF creation, video editing, persistent capture library, complete Native Messaging handoff, webcam overlays and audio capture/mixing remain planned. See [the detailed status table](docs/ROADMAP.md).

## Repository layout

```text
.github/workflows/                  # Single Windows + Chrome build workflow
assets/program/                     # Windows app branding
branding/                           # Master logo assets and guidelines
docs/                               # Architecture, development and product status
installer/windows/                  # Inno Setup installer configuration
scripts/                             # Build-time validation scripts
src/desktop/                         # .NET desktop solution projects
src/extension/chrome/                # Manifest V3 Chrome extension
tests/                               # Automated .NET tests
```

## Requirements

- Windows 10 version 1903 or later; Windows 11 recommended for running the desktop application.
- .NET 10 SDK for development and builds.
- Google Chrome 116 or later for the extension.
- Node.js 24 for extension validation.
- Inno Setup 6 to compile the Windows installer locally.

## Build the Windows solution

From the repository root in PowerShell:

```powershell
dotnet restore .\CharlieMJ.CaptureStudio.sln
dotnet build .\CharlieMJ.CaptureStudio.sln -c Release
dotnet test .\CharlieMJ.CaptureStudio.sln -c Release
```

Run the desktop application:

```powershell
dotnet run --project .\src\desktop\CharlieMJ.CaptureStudio.App\CharlieMJ.CaptureStudio.App.csproj
```

## Load the Chrome extension

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose `src/extension/chrome`.
5. Pin Charlie MJ Capture Studio to the toolbar.

The extension requests `activeTab`, `downloads`, `storage`, `tabs`, `scripting`, `tabCapture`, `desktopCapture` and `offscreen` permissions for its capture and recording features. Chrome may display additional prompts when recording begins.

For `file://` pages, enable **Allow access to file URLs** manually in the extension details. To use the extension in Incognito, enable **Allow in Incognito** manually. Chrome does not allow an extension to grant these permissions to itself.

## GitHub Actions: one workflow, two deliverable types

The single workflow is `.github/workflows/build-windows-and-chrome.yml`. It runs on pushes to `main`, pull requests targeting `main`, version tags (`v*`) and manual dispatch.

It validates the extension, checks JavaScript syntax, restores/builds/tests the .NET solution, downloads the FFmpeg recording engine, publishes a self-contained Windows x64 application, compiles the Inno Setup installer and packages the Chrome extension. A successful run uploads:

- `CharlieMJ-CaptureStudio-Setup.exe` — Windows installer with FFmpeg.
- `CharlieMJ-CaptureStudio-Portable.exe` — self-contained Windows x64 application executable.
- `CharlieMJ-CaptureStudio-Portable-Package.zip` — complete portable folder, including FFmpeg; use this package for portable desktop recording.
- `Charlie-MJ-Capture-Studio-Chrome-Extension.zip` — unpacked-install Chrome extension archive.

To download build outputs, open **GitHub → Actions → latest successful workflow run → Artifacts**. Every successful push to `main` publishes a uniquely tagged nightly prerelease; pushing a version tag such as `v1.0.0` publishes a stable GitHub Release. Pull requests build and upload artifacts but do not publish releases. See [docs/GITHUB-RELEASES.md](docs/GITHUB-RELEASES.md) for details.

## Native Messaging

A Native Messaging host foundation is included. Chrome requires a registered host manifest containing the exact extension ID in `allowed_origins`. Desktop command routing, registration and end-to-end integration are still under development. See [docs/NATIVE-MESSAGING.md](docs/NATIVE-MESSAGING.md).

## Privacy and data handling

- No OCR, text extraction or image-to-text processing is included.
- Captures are not automatically uploaded to a cloud service.
- Browser recording is user initiated and saved through Chrome Downloads.
- Incognito use requires explicit user enablement in Chrome.
- Review [docs/PRIVACY.md](docs/PRIVACY.md) before distributing builds.

## Code quality

- Nullable reference types and implicit usings are enabled for .NET projects.
- Public APIs use XML documentation where appropriate.
- Extension scripts are external files; inline event handlers are disallowed by validation.
- Central package version management is used for .NET dependencies.
- Build and test automation runs on a Windows GitHub-hosted runner.

## License

This project uses the MIT License. Review third-party dependency licenses before distributing bundled tools or media codecs.

## User guide

See [docs/USER-GUIDE.md](docs/USER-GUIDE.md) for Chrome installation, custom-area capture, captions, recording and Windows settings.

The Windows installer and complete portable ZIP include FFmpeg for MP4 recording. FFmpeg is a third-party component and is distributed under its own license; see the bundled `FFMPEG-NOTICE.txt` and the FFmpeg project website.

## Capture reliability update (1.1.1)

This update fixes custom-area selection in both the Chrome extension and Windows desktop app, corrects browser-zoom/display-scaling crop coordinates, and improves full-page scrolling/stitching. See [Capture troubleshooting](docs/CAPTURE-TROUBLESHOOTING.md) for usage notes and known browser limitations.
