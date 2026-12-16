# Charlie MJ Capture Studio — Feature Delivery Matrix

This document distinguishes working features from browser-dependent, partial, and future capabilities. A control is not marked complete merely because it appears in the interface.

Legend:
- **Implemented** — implemented in this repository and statically validated; still requires interactive Chrome testing.
- **Partial** — a useful subset is implemented; the remaining scope is explicitly described.
- **Restricted** — subject to Chrome, operating-system, codec, permission, or security restrictions.
- **Planned** — not implemented in this release.

## Phase 1 — Capture and recording foundation

| Feature | Status | Notes |
|---|---|---|
| Visible viewport screenshot | Implemented | Uses `captureVisibleTab`. |
| Drag-selected area screenshot | Implemented | Page overlay, Escape cancellation, viewport crop. |
| Full-page scrolling capture | Implemented | Scroll-and-stitch; dynamic layouts can produce seams. |
| Selected DOM element | Implemented | Captures selected element bounds where supported. |
| Manual section capture and stitching | Implemented | User captures sections and stitches them. |
| Batch URL viewport capture | Implemented | Sequential HTTP/HTTPS URLs with optional host access. |
| Localhost / development URL capture | Implemented | Requires active-tab access and a supported page. |
| Chrome internal / Web Store pages | Restricted | Chrome does not expose these pages to ordinary extension capture APIs. |
| Desktop/window capture | Implemented | Uses Chrome's explicit source picker. |
| Multiple-monitor source selection | Restricted | Depends on Chrome picker and operating system. |
| Browser tab recording with tab audio | Implemented | WebM via `MediaRecorder`; audio availability varies. |
| Selected webpage-area recording | Implemented | Cropped tab stream. |
| Webcam picture-in-picture recording | Planned | Not included in this release. |
| Microphone + system audio mixing | Planned | Not included; source audio support varies by platform. |
| Cursor effects and click visualization | Planned | Not composited into recordings in this release. |

## Phase 2 — Image and screenshot studio

| Feature | Status | Notes |
|---|---|---|
| Open local image | Implemented | Browser-supported image formats. |
| Pen, arrow, rectangle and text annotations | Implemented | Raster edits. |
| Pixelation / redaction-style tool | Implemented | Permanent raster edit; verify redaction before sharing. |
| Crop, rotate, undo, redo and reset | Implemented | Bounded raster history. |
| Title and subtitle overlay | Implemented | Permanently embedded in output image. |
| Brightness, contrast and saturation | Implemented | Applied as raster adjustments. |
| PNG, JPEG, WebP export | Implemented | Browser canvas encoders. |
| PDF export | Partial | Opens print dialog; user chooses Save as PDF. |
| Blur, polygon, magnifier, grouped layers | Planned | Not included in this release. |
| Non-destructive layers and object selection | Planned | Current editor applies edits to a raster canvas. |
| Browser/device mockups | Planned | Not included in this release. |

## Phase 3 — Video editing and subtitles

| Feature | Status | Notes |
|---|---|---|
| Local video preview | Implemented | Uses browser media playback. |
| Start/end range trim to WebM | Implemented | Re-records the selected playback range in real time. Keep Studio open. |
| SRT import/edit/export | Implemented | Text-based subtitle file handling. |
| WebVTT import/edit/export | Implemented | Timestamp normalization supported. |
| Burned-in subtitle rendering | Planned | Subtitle export is separate; no subtitle compositing pipeline. |
| Multi-track timeline, split, merge, transitions | Planned | Not included in this release. |
| MP4 and GIF export | Restricted / Planned | Requires an encoder or supported pipeline not bundled here. |
| Audio waveform, mixing and noise reduction | Planned | Not included in this release. |

## Phase 4 — Media library and documentation

| Feature | Status | Notes |
|---|---|---|
| Recent Charlie MJ downloads | Implemented | Reads Chrome Downloads history. |
| Show item in Downloads | Implemented | Does not move or delete user files. |
| Screenshot documentation builder | Implemented | Multi-image, ordered steps, title, project and introduction. |
| Self-contained HTML documentation export | Implemented | Images are embedded as data URLs. |
| PDF documentation | Implemented with browser workflow | Print dialog → Save as PDF. |
| Persistent IndexedDB asset manager, tags and folders | Planned | Current library is based on Downloads history. |
| Backup/restore and bulk media management | Planned | Not included in this release. |

## Phase 5 — Developer and DevOps workspace

| Feature | Status | Notes |
|---|---|---|
| Localhost, development, staging and production capture | Partial | Capture supported URLs; no managed environment profiles yet. |
| Browser and API capability diagnostics | Implemented | Local diagnostics only. |
| Console error collection | Planned | Not included in this release. |
| Network request inspection | Restricted / Planned | Requires a dedicated, permission-conscious implementation; response bodies are not generally available. |
| Performance snapshots and visual regression | Planned | Not included in this release. |
| Bug report packaging with attached media | Planned | Documentation builder can create walkthroughs, not issue-system integrations. |

## Phase 6 — Automation, privacy and release engineering

| Feature | Status | Notes |
|---|---|---|
| Local-first processing and no account requirement | Implemented | No remote backend or analytics. |
| Explicit screen/window picker | Implemented | User selects the source. |
| Settings page and local preferences | Implemented | See Options. |
| Capture diagnostics and error reporting in UI | Partial | Core API checks; not a full health monitor. |
| Automated static validation and release packaging | Implemented | See `scripts/` and GitHub Actions. |
| Scheduled captures and robust job queue | Planned | Chrome service worker lifecycle needs persistent-alarm and recovery design. |
| Advanced keyboard shortcut manager | Planned | Not included in this release. |
| Multi-platform browser support | Planned | This repository targets Google Chrome Manifest V3. |

## Release acceptance

A production release must pass `npm test`, `npm run validate`, and the manual Chrome checklist in `TESTING.md`. Static validation cannot certify capture fidelity, device-specific audio, or screen-picker behavior; those require real Chrome and OS testing.
