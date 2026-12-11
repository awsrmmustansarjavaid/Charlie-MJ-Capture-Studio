# Architecture

## Chrome-only product boundary

The product is one Manifest V3 extension. There is no desktop process, native executable, installer, Native Messaging host, or server dependency.

## Runtime components

- **Popup:** short-lived toolbar UI for quick actions. It delegates long work to the service worker.
- **Background service worker:** handles selection injection, full-page scrolling, screenshot acquisition, tab coordination, recording requests and operation errors. It does not depend on the popup staying open.
- **Studio page:** long-lived extension tab for editing, manual scroll-section collection, batch workflows, recording controls, downloads history and diagnostics.
- **Offscreen document:** owns canvas image processing, downloads of processed media and MediaRecorder streams where DOM/media APIs are required.
- **Options page:** stores user preferences in `chrome.storage.local`.

## Capture flow

1. The user initiates a capture from the popup or Studio.
2. The active tab is resolved using the Chrome Tabs API.
3. Visible screenshots use `chrome.tabs.captureVisibleTab`.
4. Region and element capture obtain CSS viewport bounds and crop using the actual screenshot bitmap dimensions in the offscreen processor.
5. Full-page capture reads document dimensions, scrolls through viewport positions, captures each viewport, stitches using `OffscreenCanvas`, restores the original scroll position in a `finally` block, and sends the final image to the offscreen processor.
6. The offscreen processor applies the configured caption/format and saves through `chrome.downloads`.

## Recording flow

The extension requests a tab stream ID or uses `chrome.desktopCapture.chooseDesktopMedia`. The offscreen document obtains the user-approved stream and records WebM using `MediaRecorder`. Tab audio is requested for tab capture; desktop audio is not guaranteed across platforms.

## Storage

Settings are stored in `chrome.storage.local`. Captured media is saved to Chrome Downloads. The Media Library reads matching entries from Chrome's local download history; it does not maintain a second copy of large media files.
