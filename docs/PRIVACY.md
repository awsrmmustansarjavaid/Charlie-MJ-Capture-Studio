# Privacy

Charlie MJ Capture Studio 1.0.0 is designed for local processing.

- No account, cloud service, analytics endpoint or telemetry service is included.
- Screenshot and recording data is processed in Chrome and saved through Chrome Downloads.
- Preferences are stored in `chrome.storage.local` on the user's browser profile.
- The extension does not perform OCR, page text extraction, scraping, or automatic upload.
- The extension requests active-tab access only when the user invokes a feature; recording requires Chrome's explicit source selection. URL batch capture requests optional access only to the HTTP/HTTPS origins explicitly entered by the user, before opening those pages.
- Chrome's own download history is queried to display recent files with the configured Charlie MJ prefix.

The extension cannot override Chrome's security boundaries. Users should not capture or share confidential information unless they are authorized to do so.
