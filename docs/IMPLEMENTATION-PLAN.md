# Implementation and Release Plan

## Release 2.0.0 scope

This release extends the original capture extension with a video trim/export workspace, SRT/WebVTT text workflows, image title/subtitle overlays, image adjustments, WebP export, and a self-contained screenshot documentation builder. It retains the original Manifest V3 service-worker/offscreen architecture.

## Architecture boundaries

- `background.js`: privileged Chrome API orchestration, tab capture and desktop source selection.
- `offscreen.js`: long-lived media capture and screenshot image processing.
- `popup.*`: quick capture entry point.
- `studio.*`: user-facing workspace and image editing.
- `src/video-editor/`: local video and subtitle tools.
- `src/documentation/`: local screenshot-to-document workflow.
- `options.*`: persistent user preferences.

## Six delivery phases

1. Capture and recording foundation — retain existing viewport, area, full-page, element, manual-section and URL-batch capture; retain tab/desktop recording.
2. Image studio — add caption embedding, image adjustments and WebP export; keep edits raster-based.
3. Video tools — add local preview, real-time WebM range export, and SRT/WebVTT file handling.
4. Documentation — generate printable walkthroughs and self-contained HTML with embedded screenshots.
5. Developer tools — provide supported URL capture and browser diagnostics; document console/network/performance gaps rather than claiming unsupported inspection.
6. Privacy and release — local-first operation, explicit capture consent, static validation, release packaging and manual acceptance checklist.

## Future engineering work

The full aspirational feature catalogue remains larger than the capabilities of this release. The authoritative per-feature delivery status is `FEATURE-CHECKLIST.md`. The next major engineering investments should be a persistent IndexedDB media project model, non-destructive layer engine, webcam/microphone composition, a timeline renderer, encoder strategy for MP4/GIF, developer diagnostics, and a permission-aware scheduled capture queue.
