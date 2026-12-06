# Capture troubleshooting and fixes (1.1.1)

## Custom webpage area

The Chrome extension custom-area selector now uses pointer events, captures the browser viewport dimensions, and derives the screenshot scale from the actual PNG dimensions. This avoids crop offsets caused by Windows display scaling and browser zoom. The background worker sends the selected image directly to the offscreen processor rather than routing a second request through its own message listener.

1. Open a normal `http://` or `https://` webpage. Chrome internal pages (`chrome://`), the Chrome Web Store, and other restricted pages cannot be scripted by extensions.
2. Open Charlie MJ Capture Studio and choose **Select custom area**.
3. Drag a rectangle and release. Press Escape to cancel.
4. Check the Downloads folder.

If the page is protected by the browser or an embedded cross-origin surface, select the visible browser window using Windows desktop capture instead.

## Full webpage capture and scrolling

Full-page capture now scrolls to clamped positions, waits for layout/paint, records the actual scroll offset, and stitches each viewport at its actual position. The original page scroll position is restored when capture finishes or fails. Very large pages are downscaled within browser canvas limits; pages exceeding safe canvas dimensions are rejected with a clear message.

The extension scrolls the document itself. Pages whose content is exclusively inside a custom nested scroll container, virtualized list, or cross-origin embedded frame may require selecting that region separately; Chrome does not provide a universal way to stitch every custom scrolling implementation.

## Windows desktop custom region

The WPF selection canvas now has a transparent hit-test background, so blank parts of the overlay receive mouse input. The selector activates and takes keyboard focus, supports Escape cancellation, and then closes before the selected desktop rectangle is captured.

## Permissions and limitations

The extension requires its normal Chrome permissions and a user gesture. It cannot capture restricted browser pages or bypass DRM/content protections. Desktop capture is available through the separate Windows screen/window capture workflow.
