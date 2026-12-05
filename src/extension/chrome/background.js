let offscreenReady = false;

/** Creates the offscreen document used to own MediaRecorder outside the popup. */
async function ensureOffscreenDocument() {
  if (offscreenReady) return;
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [chrome.runtime.getURL("offscreen.html")]
  });
  if (existingContexts.length) {
    offscreenReady = true;
    return;
  }

  await chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: ["USER_MEDIA", "BLOBS"],
    justification: "Record a user-selected browser tab and save the recording locally."
  });
  offscreenReady = true;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    if (message.type === "START_TAB_RECORDING") {
      await ensureOffscreenDocument();
      return chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId: message.streamId });
    }
    if (message.type === "STOP_TAB_RECORDING") {
      return chrome.runtime.sendMessage({ type: "OFFSCREEN_STOP_RECORDING" });
    }
    return undefined;
  })().then(sendResponse).catch((error) => sendResponse({ error: error.message }));
  return true;
});
