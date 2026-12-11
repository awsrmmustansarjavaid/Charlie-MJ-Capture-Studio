# Charlie MJ Capture Studio — Chrome Extension

**Version 1.0.0 · Chrome Manifest V3 · Chrome extension only**

Charlie MJ Capture Studio is a local-first screenshot and browser-recording workspace that runs entirely in Google Chrome. This repository intentionally contains **no Windows desktop application, installer, native host, or Native Messaging component**.

## Features in v1.0.0

### Capture
- Visible viewport screenshot.
- Drag-to-select screenshot region with Escape cancellation and reverse-direction selection.
- Full-page scrolling capture and canvas stitching, coordinated by the background service worker rather than the popup.
- Selected webpage element capture.
- Manual scrolling capture: collect viewport sections and stitch them into a tall image.
- Sequential HTTP/HTTPS URL batch viewport capture (asks for optional access to the specific listed sites before running).
- Configurable image caption, PNG/JPEG output, JPEG quality and filename prefix.

### Image studio
- Open local images in the Studio.
- Freehand drawing, arrows, rectangles and text annotations.
- Pixelate/blur-style redaction tool.
- Rotate, crop, export PNG/JPEG and print-to-PDF.

### Recording
- Browser-tab recording with tab audio where Chrome supplies it.
- Screen/window recording through Chrome's explicit source picker.
- WebM recording through the browser's MediaRecorder API.
- Frame-rate and quality preferences.

### Workspace and administration
- Chrome Downloads history view for Charlie MJ files.
- Settings page with local preferences.
- Diagnostics for core APIs and browser capabilities.
- Local-first operation: no analytics, OCR, text extraction, remote upload, account or backend.

## Requirements

- Google Chrome 116 or newer.
- Permission to access the active tab when a capture is requested.
- A normal webpage (`http` or `https`) for page capture. Chrome internal pages, Chrome Web Store pages and protected content cannot be captured by extensions.

## Install locally (unpacked)

1. Download and extract this repository ZIP.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the extracted `Charlie-MJ-Capture-Studio` folder — the folder containing `manifest.json`.
6. Pin **Charlie MJ Capture Studio** to the Chrome toolbar.
7. Select the extension icon and choose **Open Capture Studio**.

No installer or external program is required.

## Usage

- Use the toolbar popup for quick visible, area or full-page capture.
- Open the full Studio for element capture, manual scroll stitching, URL batch capture, image editing, recording, downloads history and diagnostics. The Studio opens in a separate Chrome popup window so the original webpage remains available for capture.
- Configure defaults using Settings in the Studio or the extension's Details → Extension options page.
- Captures are saved using Chrome Downloads. The configured filename prefix creates a folder under Downloads.

## Project structure

```text
Charlie-MJ-Capture-Studio/
├── manifest.json
├── background.js          # MV3 service worker and capture orchestration
├── popup.html/js/css      # Compact toolbar popup
├── studio.html/js/css     # Full in-browser workspace
├── offscreen.html/js      # Canvas processing and MediaRecorder
├── options.html/js/css    # Persistent settings
├── assets/icons/          # Extension icons
├── docs/                  # Architecture, privacy, testing and user guide
├── scripts/               # Static validation
└── tests/                 # Unit/static tests
```

## Important technical limits

This is a browser extension, not a native desktop recorder. It cannot capture Chrome's own UI, operating-system dialogs, arbitrary applications without Chrome's screen picker, DRM-protected video, or content Chrome itself blocks. Full-page stitching can be imperfect on virtualized feeds, sticky layouts, cross-origin frames and pages that continuously change while scrolling. Extremely long pages are downscaled to fit practical browser canvas memory limits. Manual scrolling capture is provided for pages where automatic stitching is unsuitable.

The image editor provides basic raster annotations and exports; it is not a professional non-destructive layer editor. PDF export uses Chrome's print dialog. Recording output is WebM; MP4 encoding and a multitrack timeline are not included in this release. Tab audio depends on Chrome capture behavior and the selected tab. Screen/window audio support varies by platform and Chrome source picker.

## Validate before release

```bash
node scripts/validate-extension.mjs
```

Load the unpacked extension and run the browser test checklist in [`docs/TESTING.md`](docs/TESTING.md). Static validation does not replace testing in a real Chrome session.

## Privacy

See [`docs/PRIVACY.md`](docs/PRIVACY.md). The extension processes media locally and saves through Chrome Downloads. It does not send capture data to a server.

## License

MIT. See [`LICENSE`](LICENSE).
