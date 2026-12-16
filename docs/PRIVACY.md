# Privacy and Permissions

Charlie MJ Capture Studio is designed for local-first operation.

- Captures and recordings are processed in the browser and saved using Chrome Downloads.
- The extension has no analytics, account system, cloud upload endpoint or remote media processing.
- `activeTab`, scripting and optional host permissions support user-initiated webpage capture.
- `desktopCapture` and tab capture APIs are used only after a user starts a recording; desktop/window source selection is mediated by Chrome.
- `downloads` is used to save generated files and read the extension's matching download history.
- `storage` stores user preferences and short-lived session state.

## User responsibilities

- Review the selected screen/window before confirming Chrome's picker.
- Stop recording when finished.
- Review screenshots, recordings and documentation for credentials, tokens, customer information and other sensitive content before sharing.
- Pixelation is not guaranteed secure redaction for every use case. Prefer opaque covering and verify the exported file before distribution.
- Deleting an item from Chrome Downloads is managed by Chrome, not by this extension's media history view.

## Platform restrictions

Chrome internal pages, Chrome Web Store pages, operating-system secure surfaces and DRM-protected content may be unavailable to extension capture APIs. Audio capture depends on Chrome, operating system and selected source. See `FEATURE-CHECKLIST.md` for the current delivery matrix.
