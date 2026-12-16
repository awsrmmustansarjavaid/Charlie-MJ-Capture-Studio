# Changelog

## 2.1.0 — Capture reliability and release packaging

- Fixed custom-area capture orchestration: activate and validate the intended webpage, snapshot the clean viewport before drawing the selector, then crop that exact frame using the selected CSS-pixel rectangle.
- Added regression coverage for custom-area capture sequencing and GitHub release packaging.
- Updated GitHub Actions to run tests, validate the extension, build the installable ZIP, verify its archive integrity, upload the ZIP/checksum artifacts, and publish tagged releases.

### Studio expansion (carried forward from 2.0.0)

- Added a dedicated video tools workspace with local video preview and real-time WebM range export.
- Added SRT and WebVTT import, text editing and export.
- Added image title/subtitle embedding, brightness/contrast/saturation adjustments and WebP export.
- Added a screenshot documentation builder with self-contained HTML export and print-to-PDF workflow.
- Added a six-phase implementation plan and feature delivery matrix that clearly distinguishes implemented, partial, restricted and planned capabilities.
- Expanded architecture, user, privacy and manual testing documentation.
- Updated release validation and packaging to include nested feature modules.

## 1.0.0 — Initial Chrome-only release

- Added Manifest V3 extension structure, capture orchestration, offscreen processing, screenshot capture, browser recording, basic image editing, settings and diagnostics.
