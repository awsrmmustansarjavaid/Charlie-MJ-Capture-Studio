# Charlie MJ Capture Studio

**Release 2.1.0 · Chrome Manifest V3 · Local-first media workspace**

Charlie MJ Capture Studio is a Chrome extension for webpage screenshots, scrolling capture, browser/screen recording, raster image editing, subtitle file workflows, and screenshot-based documentation. It runs locally in Chrome and does not require an account, server, or cloud upload.

> **Release scope:** This repository is a tested, feature-bearing release, not a claim that every item in the original 20-group aspirational catalogue is implemented. The exact delivery status of every feature is recorded in [`docs/FEATURE-CHECKLIST.md`](docs/FEATURE-CHECKLIST.md). Browser-restricted and future features are marked honestly.

## Implemented in 2.1.0

### Capture and recording
- Visible viewport, drag-selected area, full-page scroll-and-stitch, selected element, and manual section capture.
- Sequential batch capture for HTTP/HTTPS URL lists.
- Localhost and development-site capture where Chrome grants access.
- Browser-tab recording, selected webpage-area recording, and screen/window recording through Chrome's explicit picker.
- WebM recording with browser-provided audio tracks where available.

### Image studio
- Import local images; pen, arrow, rectangle, text and pixelation annotations.
- Crop, rotate, undo, redo and reset.
- Permanently embed a title and subtitle.
- Brightness, contrast and saturation adjustments.
- PNG, JPEG and WebP export; print-dialog PDF workflow.

### Video and subtitles
- Local video preview.
- Select start/end timestamps and export a WebM segment using browser playback capture (real-time export).
- Import/edit/export SRT and WebVTT subtitle files.

### Documentation
- Create a walkthrough from multiple screenshots, title, project name, introduction and ordered step descriptions.
- Export a self-contained HTML document with embedded images.
- Preview/print and choose Save as PDF in Chrome's print dialog.

### Workspace and privacy
- Recent Charlie MJ downloads history and Chrome Downloads shortcuts.
- Local preferences, capability diagnostics, release validation and packaging.
- No analytics, remote media upload, account or backend.

## Requirements

- Google Chrome 116 or newer (current stable Chrome recommended).
- A normal HTTP/HTTPS webpage for page capture.
- User approval for screen/window capture through Chrome's picker.
- Browser support for the media codec used by a given recording/export.

## Install as an unpacked extension

1. Download and extract this repository.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the `Charlie-MJ-Capture-Studio` folder containing `manifest.json`.
6. Pin the extension and open it from the Chrome toolbar.

## Development and validation

```bash
npm install
npm test
npm run validate
npm run package
```

Or run the checks directly:

```bash
node scripts/validate-extension.mjs
bash scripts/package-extension.sh
```

The installable ZIP is written to `dist/`; generated build artifacts are excluded from source control.

## Repository layout

```text
Charlie-MJ-Capture-Studio/
├── manifest.json
├── background.js                 # MV3 capture and permission orchestration
├── offscreen.js                  # MediaRecorder and screenshot processing
├── popup.html / popup.js / popup.css
├── studio.html / studio.js / studio.css
├── options.html / options.js / options.css
├── src/
│   ├── video-editor/             # Video trim and subtitle tools
│   ├── documentation/            # Screenshot walkthrough builder
│   └── [feature domains]/        # Reserved modular boundaries for expansion
├── assets/icons/
├── docs/                         # Architecture, feature matrix, privacy, testing
├── scripts/                      # Validation and release packaging
└── .github/workflows/            # CI validation and release artifacts
```

## Important limitations

- Chrome internal pages (`chrome://`), the Chrome Web Store, secure OS surfaces and some protected content are not available to ordinary extension capture APIs.
- Desktop/window and monitor capture depend on Chrome's picker and operating-system support.
- Full-page stitching may have seams on virtualized feeds, sticky layouts, cross-origin frames and dynamic pages.
- Very large pages may be downscaled to stay within canvas limits.
- Recording output is WebM. MP4 encoding is not bundled.
- Video trim export records the selected playback range in real time; keep the Studio open until it completes.
- SRT/VTT tools edit and export subtitle files but do not burn subtitles into video.
- The image editor is raster-based, not a non-destructive multi-layer design application.
- The media library reads Chrome Downloads history; it is not yet an IndexedDB asset manager with project folders and tags.
- Console/network/performance diagnostics, webcam composition, multi-track editing, scheduling, and other unimplemented items are identified in the feature matrix.

See:
- [`docs/FEATURE-CHECKLIST.md`](docs/FEATURE-CHECKLIST.md) — all 20 feature groups mapped to delivery status.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — runtime architecture and data flows.
- [`docs/IMPLEMENTATION-PLAN.md`](docs/IMPLEMENTATION-PLAN.md) — six-phase scope and future work.
- [`docs/USER-GUIDE.md`](docs/USER-GUIDE.md) — installation and usage.
- [`docs/TESTING.md`](docs/TESTING.md) — automated and manual acceptance checklist.
- [`docs/PRIVACY.md`](docs/PRIVACY.md) — permissions and data handling.

## License

MIT. See [`LICENSE`](LICENSE).

## GitHub Actions release workflow

- Push or open a pull request against `main` to run the automated tests and extension validation.
- Push to `main` or run the build workflow manually to create the installable ZIP and checksum as downloadable workflow artifacts.
- To publish a GitHub Release, make sure `manifest.json` contains the intended version, then create and push a matching tag (for example `v2.1.0`). The workflow rejects tags that do not match the manifest version and attaches the ZIP plus checksum to the release.

The release ZIP has `manifest.json` at its archive root. To install it, extract the ZIP and load the extracted folder containing `manifest.json` from `chrome://extensions` with Developer mode enabled.
