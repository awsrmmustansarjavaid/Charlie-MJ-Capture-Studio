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

/**
 * Show a page-level drag selector and return CSS-pixel viewport coordinates.
 * Pointer events work with mouse, pen and touch, and the original page scroll
 * style is restored on both completion and cancellation.
 */
async function selectPageArea(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => new Promise((resolve) => {
      const existing = document.getElementById("cmj-area-selector");
      if (existing) existing.remove();

      const root = document.documentElement;
      const previousOverflow = root.style.overflow;
      const overlay = document.createElement("div");
      overlay.id = "cmj-area-selector";
      Object.assign(overlay.style, {
        position: "fixed", inset: "0", width: "100vw", height: "100vh",
        zIndex: "2147483647", cursor: "crosshair", touchAction: "none",
        pointerEvents: "auto", userSelect: "none", boxSizing: "border-box",
        background: "rgba(8, 18, 35, .28)"
      });
      root.style.overflow = "hidden";

      const hint = document.createElement("div");
      hint.textContent = "Drag to select capture area · Esc to cancel";
      Object.assign(hint.style, {
        position: "absolute", top: "18px", left: "50%", transform: "translateX(-50%)",
        zIndex: "1", pointerEvents: "none", whiteSpace: "nowrap",
        background: "#10223d", color: "white", padding: "10px 14px",
        borderRadius: "8px", font: "13px Segoe UI, sans-serif", boxShadow: "0 4px 18px #0008"
      });
      const selection = document.createElement("div");
      Object.assign(selection.style, {
        position: "absolute", border: "2px solid #22b9ff",
        background: "rgba(34,185,255,.18)", display: "none",
        boxSizing: "border-box", pointerEvents: "none"
      });
      overlay.append(hint, selection);
      root.appendChild(overlay);

      let startX = 0, startY = 0, pointerId = null;
      const cleanup = (value) => {
        window.removeEventListener("keydown", onKey, true);
        root.style.overflow = previousOverflow;
        overlay.remove();
        resolve(value);
      };
      const onKey = (event) => {
        if (event.key === "Escape") {
          event.preventDefault(); event.stopPropagation(); cleanup(null);
        }
      };
      window.addEventListener("keydown", onKey, true);

      overlay.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target === hint) return;
        event.preventDefault(); event.stopPropagation();
        pointerId = event.pointerId;
        startX = event.clientX; startY = event.clientY;
        selection.style.display = "block";
        overlay.setPointerCapture(pointerId);
        selection.style.left = `${startX}px`;
        selection.style.top = `${startY}px`;
        selection.style.width = "1px";
        selection.style.height = "1px";
      });
      overlay.addEventListener("pointermove", (event) => {
        if (pointerId === null || event.pointerId !== pointerId) return;
        event.preventDefault();
        const left = Math.min(startX, event.clientX);
        const top = Math.min(startY, event.clientY);
        Object.assign(selection.style, {
          left: `${left}px`, top: `${top}px`,
          width: `${Math.abs(event.clientX - startX)}px`,
          height: `${Math.abs(event.clientY - startY)}px`
        });
      });
      overlay.addEventListener("pointerup", (event) => {
        if (pointerId === null || event.pointerId !== pointerId) return;
        event.preventDefault();
        const left = Math.max(0, Math.min(startX, event.clientX));
        const top = Math.max(0, Math.min(startY, event.clientY));
        const right = Math.min(window.innerWidth, Math.max(startX, event.clientX));
        const bottom = Math.min(window.innerHeight, Math.max(startY, event.clientY));
        const width = right - left, height = bottom - top;
        pointerId = null;
        cleanup(width >= 4 && height >= 4 ? {
          x: left, y: top, width, height,
          viewportWidth: window.innerWidth, viewportHeight: window.innerHeight
        } : null);
      });
      overlay.addEventListener("pointercancel", () => { pointerId = null; cleanup(null); }, { once: true });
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
        type: "OFFSCREEN_PROCESS_IMAGE", dataUrl: image, crop: area,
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
