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
