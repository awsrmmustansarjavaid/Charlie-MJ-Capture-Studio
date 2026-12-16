# Testing and Acceptance Checklist

## Automated checks

```bash
npm test
npm run validate
```

These checks validate JSON, JavaScript syntax, expected files and local script/style references. They do not simulate Chrome capture APIs.

## Manual Chrome checks

- [ ] Load the unpacked extension in current stable Chrome.
- [ ] Confirm popup, options and Studio open without console errors.
- [ ] Capture a normal viewport screenshot and verify the downloaded image.
- [ ] Capture a selected area in both drag directions and cancel with Escape.
- [ ] Capture a full page with a long static page; verify scroll position is restored.
- [ ] Capture an element and manually stitch multiple sections.
- [ ] Run a short HTTP/HTTPS URL batch and verify original tab focus is restored.
- [ ] Verify localhost capture on a local development server.
- [ ] Verify restricted pages fail with a clear explanation rather than crashing.
- [ ] Record a browser tab, stop, and play the WebM output.
- [ ] Record a user-selected screen/window and verify Chrome's source picker appears.
- [ ] Verify selected-area recording and tab audio on supported platforms.
- [ ] Import an image; test pen, arrow, rectangle, text, pixelation, crop, rotate, undo and redo.
- [ ] Test title/subtitle overlay, brightness/contrast/saturation, PNG/JPEG/WebP exports.
- [ ] Load a video, export a short range and verify the resulting WebM.
- [ ] Import SRT and VTT samples; export both formats and inspect timestamps.
- [ ] Build a walkthrough from multiple images; verify HTML export and Print → Save as PDF.
- [ ] Verify media library shows completed Charlie MJ downloads.
- [ ] Run diagnostics and confirm no diagnostic data is transmitted.
- [ ] Inspect browser console and verify no unhandled errors.

## Release criteria

All applicable checks must pass on the supported Chrome version and target operating systems. Record platform-specific audio and screen-picker limitations in release notes. Do not mark a feature complete based only on a static validation result.
