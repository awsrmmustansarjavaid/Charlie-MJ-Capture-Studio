const captureButton = document.querySelector("#captureVisible");
const recordButton = document.querySelector("#recordScreen");
const statusText = document.querySelector("#status");

/**
 * Captures the active tab's visible viewport and downloads the image locally.
 * Chrome's activeTab permission grants temporary access after the user clicks
 * the extension action; no broad host permission is required.
 */
captureButton.addEventListener("click", async () => {
  captureButton.disabled = true;
  statusText.textContent = "Capturing visible tab…";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.windowId) {
      throw new Error("No active browser tab was found.");
    }

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: "png"
    });

    const timestamp = new Date().toISOString().replaceAll(":", "-");
    await chrome.downloads.download({
      url: dataUrl,
      filename: `Charlie-MJ-Capture-Studio/${timestamp}.png`,
      saveAs: true
    });

    statusText.textContent = "Screenshot saved through Chrome downloads.";
  } catch (error) {
    statusText.textContent = error instanceof Error
      ? error.message
      : "Screenshot capture failed.";
  } finally {
    captureButton.disabled = false;
  }
});

/**
 * Opens Chrome's native screen picker. The browser controls which screen,
 * window, or tab may be shared. This popup records a short-lived stream
 * preview only in this initial scaffold; persistent recording/export is a
 * planned milestone and is not represented as complete.
 */
recordButton.addEventListener("click", async () => {
  statusText.textContent =
    "Screen recording is planned; browser recording controls are not yet implemented.";
});
