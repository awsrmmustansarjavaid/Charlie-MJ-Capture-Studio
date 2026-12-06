let offscreenReady = false;
let recordingActive = false;

/** Ensure a single offscreen document owns media and canvas processing. */
async function ensureOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [chrome.runtime.getURL("offscreen.html")]
  });
  if (contexts.length) { offscreenReady = true; return; }
  if (!offscreenReady) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html", reasons: ["USER_MEDIA", "BLOBS"],
      justification: "Process user-requested screenshots and record a user-selected browser or desktop source."
    });
    offscreenReady = true;
  }
}

/** Show a drag-to-select overlay in the active webpage and return viewport coordinates. */
async function selectPageArea(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => new Promise((resolve) => {
      if (document.getElementById("cmj-area-selector")) return resolve(null);
      const overlay = document.createElement("div");
      overlay.id = "cmj-area-selector";
      Object.assign(overlay.style, {
        position: "fixed", inset: "0", zIndex: "2147483647", cursor: "crosshair",
        background: "rgba(8, 18, 35, .22)", userSelect: "none"
      });
      const hint = document.createElement("div");
      hint.textContent = "Drag to select capture area · Esc to cancel";
      Object.assign(hint.style, { position: "absolute", top: "18px", left: "50%", transform: "translateX(-50%)", background: "#10223d", color: "white", padding: "10px 14px", borderRadius: "8px", font: "13px Segoe UI, sans-serif", boxShadow: "0 4px 18px #0008" });
      const selection = document.createElement("div");
      Object.assign(selection.style, { position: "absolute", border: "2px solid #22b9ff", background: "rgba(34,185,255,.15)", display: "none" });
      overlay.append(hint, selection); document.documentElement.appendChild(overlay);
      let startX = 0, startY = 0, dragging = false;
      const cleanup = (value) => { window.removeEventListener("keydown", onKey, true); overlay.remove(); resolve(value); };
      const onKey = (event) => { if (event.key === "Escape") cleanup(null); };
      window.addEventListener("keydown", onKey, true);
      overlay.addEventListener("mousedown", (event) => {
        if (event.target === hint) return;
        dragging = true; startX = event.clientX; startY = event.clientY;
        selection.style.display = "block";
      });
      overlay.addEventListener("mousemove", (event) => {
        if (!dragging) return;
        const left = Math.min(startX, event.clientX), top = Math.min(startY, event.clientY);
        Object.assign(selection.style, { left: `${left}px`, top: `${top}px`, width: `${Math.abs(event.clientX-startX)}px`, height: `${Math.abs(event.clientY-startY)}px` });
      });
      overlay.addEventListener("mouseup", (event) => {
        if (!dragging) return; dragging = false;
        const left = Math.min(startX, event.clientX), top = Math.min(startY, event.clientY);
        const width = Math.abs(event.clientX-startX), height = Math.abs(event.clientY-startY);
        cleanup(width > 4 && height > 4 ? { x: left, y: top, width, height, devicePixelRatio: window.devicePixelRatio || 1 } : null);
      });
    })
  });
  return result;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type?.startsWith("OFFSCREEN_")) return false;
  (async () => {
    if (message.type === "CAPTURE_SELECTED_AREA") {
      const area = await selectPageArea(message.tabId);
      if (!area) throw new Error("Area selection cancelled or too small.");
      await new Promise((resolve) => setTimeout(resolve, 100));
      const image = await chrome.tabs.captureVisibleTab(message.windowId, { format: "png" });
      await ensureOffscreenDocument();
      const preferences = await chrome.storage.local.get({ captureCaption: "", filenamePrefix: "Charlie-MJ-Captures", imageFormat: "png", imageQuality: 90 });
      const extension = preferences.imageFormat === "jpeg" ? "jpg" : "png";
      const response = await chrome.runtime.sendMessage({
        type: "PROCESS_CAPTURE_IMAGE", dataUrl: image, crop: area,
        caption: preferences.captureCaption,
        imageFormat: preferences.imageFormat, imageQuality: Number(preferences.imageQuality),
        filename: `${preferences.filenamePrefix}/Selected-Area-${new Date().toISOString().replaceAll(":", "-")}.${extension}`
      });
      if (!response?.ok) throw new Error(response?.error || "Could not save selected area.");
      return { ok: true };
    }
    if (message.type === "START_RECORDING") {
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId: message.streamId, source: message.source });
      if (result?.ok) recordingActive = true;
      return result;
    }
    if (message.type === "REQUEST_SELECTED_AREA_RECORDING") {
      const area = await selectPageArea(message.tabId);
      if (!area) throw new Error("Area selection cancelled or too small.");
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: message.tabId });
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId, source: "tab", crop: area });
      if (result?.ok) recordingActive = true;
      return result;
    }
    if (message.type === "REQUEST_DESKTOP_RECORDING") {
      const streamId = await new Promise((resolve, reject) => {
        chrome.desktopCapture.chooseDesktopMedia(["screen", "window"], (id) => {
          if (chrome.runtime.lastError || !id) reject(new Error(chrome.runtime.lastError?.message || "Screen selection cancelled."));
          else resolve(id);
        });
      });
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId, source: "desktop" });
      if (result?.ok) recordingActive = true;
      return result;
    }
    if (message.type === "STOP_RECORDING") {
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_STOP_RECORDING" });
      if (result?.ok) recordingActive = false;
      return result;
    }
    if (message.type === "GET_RECORDING_STATE") return { ok: true, recording: recordingActive };
    if (message.type === "PROCESS_CAPTURE_IMAGE") {
      await ensureOffscreenDocument();
      return chrome.runtime.sendMessage({ type: "OFFSCREEN_PROCESS_IMAGE", ...message });
    }
    return { ok: false, error: "Unknown extension command." };
  })().then(sendResponse).catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
