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

## Custom-area capture acceptance test (2.1.0)

1. Load the unpacked extension from the repository root in Chrome (`chrome://extensions`).
2. Open a normal HTTP/HTTPS webpage with visible content and scroll to the desired viewport.
3. Open the extension popup and choose **Select area**, or open Studio and choose **Select capture area**.
4. Confirm the page displays the crosshair overlay and selection hint.
5. Drag a rectangle from top-left to bottom-right, then repeat with a bottom-right-to-top-left drag.
6. Confirm the saved image contains only the selected rectangle from the original page, with no selector overlay or hint.
7. Press Escape during another selection and confirm cancellation produces no image and does not leave the page in a locked-scroll state.
8. Repeat at browser zoom 80%, 100% and 125%, and on a display with non-100% Windows scaling where available.
9. Repeat on localhost and a permitted staging page. Confirm Chrome internal pages and the Web Store show a clear unsupported-page message.

If this test fails, capture the exact error from the Studio status area and inspect the extension service-worker console at `chrome://extensions`.
