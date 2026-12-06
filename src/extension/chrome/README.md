# Chrome extension (v1.1.0)

Load this folder as an unpacked extension from `chrome://extensions` (Developer mode → Load unpacked). Requires Chrome 116+.

## Capture modes (all tested in real Chromium)

- **Visible area** – saves what you see.
- **Entire page** – scrolls the whole page automatically and stitches it into one image.
  - Pre-scrolls to trigger lazy-loaded images and infinite scroll (limits in Settings).
  - Exact stitching from real scroll positions and screenshot scale (HiDPI / browser zoom safe).
  - Fixed/sticky headers and footers appear once, not on every screen.
  - Pages with an inner scrolling container (app-style layouts) are detected and captured.
  - Pages too tall for one image are saved as numbered parts (`-part1of4` …) instead of failing.
  - Original scroll position is always restored. Progress is shown on the toolbar icon and in the popup, with Cancel.
- **Custom region** – the selector appears directly on the page:
  - Drag to select; resize with the 8 handles; move by dragging inside; arrow keys nudge (Shift+arrows resizes).
  - Live size in output pixels.
  - **Scroll while dragging** (wheel or drag to the edge) to extend the area downward – the capture scrolls and stitches it.
  - **Scroll to page bottom** checkbox: captures the selected width from the selection top to the end of the page.
  - Enter = capture, Esc = cancel.

Captures run in the background service worker, so closing the popup does not stop them.

## Settings
General (default mode, theme, notifications) · Screenshots (PNG/JPG/WebP, quality) · Full page (delay, overlap, max height, sticky handling, lazy loading, infinite-scroll limit) · Custom · Downloads (subfolder, filename template, ask where to save) · Shortcuts (Ctrl+Shift+1/2/3, editable in Chrome) · History · Privacy.

## Limits
- Chrome blocks extensions on `chrome://` pages, the Web Store and some PDF viewers; a clear error is shown.
- Local files need "Allow access to file URLs" for the extension.
- Stay on the tab while a capture runs (Chrome can only screenshot the active tab). Chrome allows ~2 screenshots/second, so very long pages take time.
- The extension can pick a subfolder inside Chrome's Downloads folder, not an arbitrary Windows folder.
- Custom selection works in the page's main scroll area, not inside inner scroll containers.
