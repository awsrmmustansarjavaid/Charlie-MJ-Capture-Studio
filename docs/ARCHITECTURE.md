# Architecture

Charlie MJ Capture Studio is a Chrome Manifest V3 extension. It is not a native desktop recorder and does not use a server.

## Runtime components

1. **Popup** — short-lived toolbar UI for quick capture actions.
2. **Service worker (`background.js`)** — owns privileged capture orchestration so popup closure does not cancel long-running full-page capture.
3. **Offscreen document (`offscreen.html` / `offscreen.js`)** — owns media streams, `MediaRecorder`, canvas processing and downloads that should outlive the popup.
4. **Studio page** — dedicated workspace for capture, image editing, recording, video tools, documentation, library history and diagnostics.
5. **Options page** — persistent preferences stored in `chrome.storage.local`.
6. **Feature modules (`src/`)** — isolated feature domains that can be expanded without turning the Studio controller into a monolith.

## Data flow

- Screenshot: Studio → service worker → Chrome tab capture → offscreen canvas processing → Chrome Downloads.
- Full page: service worker reads page dimensions, scrolls and captures viewport tiles, stitches them, then sends the image to the offscreen processor.
- Recording: Studio requests an explicit tab or desktop source → service worker creates an offscreen document → offscreen `MediaRecorder` → Chrome Downloads.
- Video trim: local file is loaded into a Studio video element; a selected range is played into `captureStream()` and recorded to WebM.
- Documentation: local images are read as data URLs and assembled into a self-contained HTML document. PDF output uses Chrome's print dialog.

## Security and privacy

- No analytics, remote media upload, cloud account or backend.
- Screen/window recording uses Chrome's user-visible source picker.
- Optional host permissions are requested for sites as needed.
- User-provided text is HTML-escaped before document generation.
- Media remains in the browser and Downloads unless the user explicitly exports or shares it.

## Known limitations

See `FEATURE-CHECKLIST.md` and `PRIVACY.md`. Browser APIs and operating-system capture paths vary. Chrome internal pages and the Web Store are restricted. WebM is the native recording output; MP4 is not bundled. Full-page stitching cannot perfectly reconstruct all virtualized or continuously changing pages.
