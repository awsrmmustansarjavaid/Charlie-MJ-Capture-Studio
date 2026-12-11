# Charlie MJ Capture Studio 2.0

Chrome extension for local screenshots and recording.

## Install
Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, select `extension/`.

## Features
- Visible, area, element, full-page (vertical), all-tabs and URL-list capture
- Tab, screen and area recording; tab audio and microphone; WebM, or MP4 where Chrome supports it
- PNG, JPEG, WebP; images to PDF; download history with search and delete
- Shortcuts: Alt+Shift+V (visible), A (area), F (full page)

## Not included
Editors, webcam overlay, manual and nested-container scrolling, preview/rename/tags.

## Develop
`npm run validate && npm test`. Push a `v2.0.0` tag to publish a release.

## Privacy
Captures are processed on your device and nothing is uploaded. Settings and a short error log stay in Chrome storage.
