# Chrome extension

Load this folder as an unpacked extension from `chrome://extensions`.

## Current functionality

- Capture the visible viewport of the active tab.
- Save the PNG through Chrome's Downloads API.
- Uses `activeTab`; it does not request access to every website.

## Planned functionality

- Full-page scrolling capture and stitching.
- Scroll-container and element capture.
- Tab/window/desktop recording with explicit browser consent.
- Native Messaging integration with the Windows application.

The extension package includes the current branded PNG icon exports. Review Chrome Web Store listing assets and policies before store submission.

## Capture modes

- **Visible** saves the currently visible browser viewport.
- **Entire page** scrolls through the document, captures overlapping viewport tiles, and stitches them into one image. The page's original scroll position is restored when capture finishes.
- **Custom region** opens a selection tab. Drag a rectangle over the original viewport screenshot. The rectangle's horizontal bounds are captured from its selected top edge down to the bottom of the webpage, scrolling and stitching as needed. The source webpage is reactivated briefly for each screenshot and the selector tab is restored between shots.

Chrome cannot capture restricted browser pages such as `chrome://` pages, the Chrome Web Store, or some built-in PDF viewers. Very large pages may exceed browser canvas limits; in that case use Visible capture or select a narrower custom region.
