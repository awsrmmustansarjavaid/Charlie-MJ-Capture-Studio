# Product implementation status

This document separates source implementation from features that still need engineering and end-to-end validation.

| Area | Current implementation status |
|---|---|
| Windows WPF application shell | Implemented |
| Windows virtual-desktop PNG capture | Implemented through GDI |
| Windows selected-rectangle PNG capture | Implemented through a desktop drag-selection overlay |
| Windows selected-rectangle MP4 recording | Implemented through FFmpeg `gdigrab`; video-only |
| Windows settings page | Implemented for output directory, filename prefix, FPS and quality |
| Chrome visible viewport capture | Implemented |
| Chrome full-page capture | Scroll-and-stitch implementation; dynamic pages may need review |
| Chrome selected webpage-area capture | Implemented through an injected drag-selection overlay |
| Chrome screenshot caption | Implemented as a rendered footer caption |
| Chrome settings page | Implemented for caption, filename, PNG/JPEG, image quality and recording quality/FPS |
| Chrome tab recording | Implemented to WebM |
| Chrome selected webpage-area recording | Implemented by cropping a tab stream to the selected rectangle |
| Chrome screen/window recording | Implemented through Chrome's explicit desktop-source picker; video-only |
| Chrome all-tabs and URL-list capture | Implemented sequentially for accessible HTTP(S) pages |
| Native Messaging host | Protocol foundation; desktop command routing and installer registration remain incomplete |
| Image annotation/editor | Planned |
| PDF export and page management | Planned |
| Video editing/conversion | Planned |
| Capture library, database and recovery | Planned |
| Incognito-specific workflow | Requires user-enabled Chrome incognito access; separate history is not implemented |
| Local `file://` capture | Requires user-enabled file URL access; supported coverage needs validation |

## Engineering notes

- Windows recording requires the FFmpeg executable bundled in the setup and complete portable ZIP packages. The standalone portable EXE by itself does not include the FFmpeg sidecar.
- The current Windows recorder captures a selected desktop rectangle without microphone or system audio.
- Chrome recording exports video-only WebM. Audio capture and MP4 conversion are not included in this release.
- Full-page capture uses repeated viewport screenshots and canvas stitching. Sticky elements, lazy loading, infinite scrolling, cross-origin frames and very long pages can affect results.
- Chrome controls protected pages and special browser URLs. The extension cannot capture every Chrome-internal or protected surface.
- The new Windows and Chrome features are source-implemented but still require the Windows GitHub Actions build and real-device browser/desktop testing before being treated as production verified.
- Native Messaging currently has a host foundation only. Do not advertise a complete desktop/extension handoff until host registration, request validation and desktop command routing are delivered.

## Explicitly excluded scope

OCR, optical character recognition, image-to-text conversion, text extraction, searchable screenshot indexing and related dependencies are intentionally excluded.

## Next engineering milestones

1. Run automated browser-level tests for extension capture and recording flows.
2. Run Windows integration tests on single- and multi-monitor setups and mixed-DPI displays.
3. Complete Native Messaging registration and secure desktop command routing.
4. Add image editing, annotation and PDF export modules.
5. Add audio-device selection and crash recovery.
6. Add local capture history, tags, retention and cleanup controls.
7. Validate installer upgrades, signing and clean-machine installation.
