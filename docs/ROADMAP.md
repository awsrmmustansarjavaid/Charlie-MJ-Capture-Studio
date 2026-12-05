# Product implementation status

This document separates working functionality from planned work. A module is not considered implemented merely because its interface or build target exists.

| Area | Current implementation status |
|---|---|
| Windows WPF application shell | Implemented |
| Windows virtual-desktop PNG capture | Initial implementation |
| Chrome visible-tab PNG capture | Implemented |
| Chrome full-page capture | Initial scroll-and-stitch implementation; dynamic pages may need manual review |
| Chrome all-tabs capture | Implemented for accessible HTTP(S) tabs in the current window |
| Chrome URL-list capture | Implemented for sequential HTTP(S) page captures |
| Chrome tab recording | Implemented using `tabCapture`, offscreen document and WebM output |
| Native Messaging host | Protocol foundation; desktop command routing and installer registration remain incomplete |
| Desktop region/window capture | Planned |
| Desktop screen recording and audio | Planned |
| Webcam overlay | Planned |
| Image annotation/editor | Planned |
| PDF export and page management | Planned |
| Video editing/conversion | Planned |
| Capture library, database and recovery | Planned |
| Incognito-specific workflow | Requires user-enabled Chrome incognito access; separate history is planned |
| Local `file://` capture | Requires user-enabled file URL access; supported coverage needs validation |

## Engineering notes

- Full-page capture uses repeated viewport screenshots and canvas stitching. Sticky elements, lazy-loaded content, infinite scrolling, cross-origin frames and extremely long pages can affect results.
- All-tabs and URL-list capture operate sequentially to avoid overloading Chrome and to preserve predictable download behavior.
- Tab recording exports WebM. Browser support for codecs varies; MP4 conversion is not currently included.
- Chrome controls protected pages and special browser URLs. The extension cannot capture every Chrome-internal or protected surface.
- Native Messaging currently has a host foundation only. Do not advertise a complete desktop/extension handoff until host registration, request validation and desktop command routing are delivered.

## Explicitly excluded scope

OCR, optical character recognition, image-to-text conversion, text extraction, searchable screenshot indexing and related dependencies are intentionally excluded from this product.

## Next engineering milestones

1. Add automated browser-level tests for extension capture and recording flows.
2. Implement a proper Windows capture service for monitor, window and region selection.
3. Complete Native Messaging registration and secure desktop command routing.
4. Add image editing, annotation and PDF export modules.
5. Add desktop recording, audio-device selection and recovery.
6. Add local capture history, tags, retention and cleanup controls.
7. Validate installer upgrades, signing and clean-machine installation.
