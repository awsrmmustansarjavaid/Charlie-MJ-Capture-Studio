# Changelog

## 1.1.1 — Capture reliability fixes

- Fixed Chrome custom-area capture message routing so the selected image reaches the offscreen image processor.
- Reworked the webpage area selector to use pointer events and explicit viewport coordinates.
- Corrected selected-area crop scaling for browser zoom and Windows display scaling by deriving the raster scale from the captured image.
- Reworked full-page capture to use clamped scroll positions, wait for page paint, stitch using actual scroll offsets, and restore the original scroll position.
- Added safe canvas sizing for very long pages.
- Fixed the Windows region selector canvas hit-testing so the user can start a selection anywhere on the overlay.
- Improved selector activation, keyboard focus, and Escape cancellation.

## 1.1.0

- Initial Chrome extension and Windows desktop capture studio source release.
