# Capture reliability fixes — v1.1.1

This source update addresses the reported custom-area and full-page scroll issues.

- Chrome custom-area capture now sends the selected screenshot directly to the offscreen processor.
- The selection overlay uses pointer events and reports viewport dimensions.
- Cropping uses the actual screenshot-to-viewport scale, accounting for browser zoom and Windows display scaling.
- Full-page capture scrolls to valid offsets, waits for paint, stitches at actual scroll positions, and restores the original scroll position.
- The Windows selection canvas has a transparent hit-test background and receives focus for reliable mouse selection and Escape cancellation.

Validation performed in this environment:

- All Chrome extension JavaScript files pass `node --check`.
- `scripts/validate-extension.mjs` passes.
- JSON, XAML, project and props XML parse successfully.
- A Windows/.NET build and interactive Chrome/Windows capture test still need to run on Windows with Chrome installed. This environment has no .NET SDK or interactive Windows desktop.
