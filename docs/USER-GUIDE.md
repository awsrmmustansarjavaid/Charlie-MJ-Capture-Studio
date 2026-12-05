# Charlie MJ Capture Studio — User Guide

## Chrome extension

1. Open `chrome://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select `src/extension/chrome`.
3. Open the extension popup. Use **Select custom area** and drag over a webpage rectangle; press Escape to cancel.
4. Enter a custom caption in the popup. The caption is rendered as a footer strip on exported screenshots.
5. Select the gear icon to open the dedicated extension settings page. Configure the default caption, filename prefix, PNG/JPEG output, image quality, recording frame rate and recording quality.
6. Recording supports the current tab, a selected webpage rectangle, or a screen/window selected in Chrome's own sharing picker. Recordings are WebM files.

Chrome requires the user to approve screen/window sharing. Browser-internal pages, protected content and some PDF viewers may refuse capture. Incognito access and file URL access are opt-in settings controlled by Chrome.

## Windows application

1. Install the Windows setup package, or extract the complete `CharlieMJ-CaptureStudio-Portable-Package.zip` to a folder.
2. Open **Capture workspace** and choose **Capture entire desktop** or **Select capture area**.
3. To record, choose **Select area and start recording**, drag the rectangle, and press **Stop and save recording** when finished.
4. Open **Settings** to choose the output folder, filename prefix, frame rate and recording quality.

The complete installer and portable ZIP include `ffmpeg.exe`, which is used for MP4 recording. The standalone portable EXE by itself does not include this sidecar executable; use the portable ZIP for the full recording feature set.

## Privacy and limitations

- Capture and recording files are saved locally through the operating system or browser download manager.
- The extension does not implement OCR or text extraction.
- The current Windows recorder records selected desktop video without microphone or system audio.
- The Chrome recorder records video without audio in this release.
- The current Windows region selector is a desktop rectangle; it is not a window-specific capture selector.
