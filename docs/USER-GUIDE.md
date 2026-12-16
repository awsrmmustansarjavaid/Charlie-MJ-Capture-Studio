# User Guide

## Install

1. Extract the repository ZIP.
2. Open `chrome://extensions` in Google Chrome.
3. Enable Developer mode.
4. Choose **Load unpacked** and select the folder containing `manifest.json`.
5. Pin Charlie MJ Capture Studio to the toolbar.

## Capture

Open the target HTTP/HTTPS webpage, open the extension, and use viewport, area, full-page or element capture. Use manual section capture when a page has virtualized content or sticky elements that do not stitch cleanly. Batch capture accepts HTTP/HTTPS URLs and may request optional host access.

## Edit screenshots

Open Studio → Image editor. Import an image, choose a drawing tool, adjust color and stroke width, and use undo/redo. Crop and rotate are raster operations. Title/subtitle overlays and image adjustments are permanently applied to the current image. Export PNG, JPEG or WebP. PDF uses the browser print dialog.

## Record

Open Studio → Recorder. Choose the current tab, selected page area or screen/window. Chrome displays its source picker for desktop capture. Stop the recording to save a WebM file. Keep in mind that audio support depends on Chrome and the selected source.

## Video and subtitles

Open Studio → Video tools. Load a local video, set start/end seconds, then export the selected range as WebM. Export runs in real time and the Studio must remain open. Import SRT or VTT subtitle text, edit it, and export either format. Subtitle tracks are not burned into video by this release.

## Documentation

Open Studio → Documentation. Add a title, project name, introduction, screenshot images and one step description per line in matching order. Preview/print opens the browser print dialog; choose Save as PDF. HTML export embeds the selected images in a self-contained file.

## Media and settings

The media library lists recent completed Charlie MJ items from Chrome Downloads. Use Show in Downloads to locate a file. Preferences are available from Studio → Settings.

## Privacy

All processing is local. Review screenshots and recordings for secrets or personal information before sharing them. See `PRIVACY.md`.

## Custom-area screenshot

1. Navigate to the webpage you want to capture (HTTP or HTTPS).
2. Open the extension and choose **Select area**, or open the Studio workspace and choose **Select capture area**.
3. Drag across the page to draw a rectangle. The selection can be drawn in either direction.
4. Press **Escape** to cancel. A successful selection is cropped from the clean viewport snapshot and saved to Chrome Downloads.

Custom-area capture is not available on Chrome internal pages, the Chrome Web Store, or protected browser surfaces. If capture fails, check that the intended webpage is still open and that Chrome has granted the extension access to that site.
