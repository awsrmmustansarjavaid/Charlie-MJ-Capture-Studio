import { DEFAULTS, fileName } from "./shared.js";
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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const inPage = async (tabId, func, ...args) => (await chrome.scripting.executeScript({ target: { tabId }, func, args }))[0].result;
// Chrome allows only two captureVisibleTab calls per second.
const grab = async (windowId) => { await sleep(600); return chrome.tabs.captureVisibleTab(windowId, { format: "png" }); };

async function toOffscreen(message) {
  await ensureOffscreenDocument();
  const result = await chrome.runtime.sendMessage(message);
  if (!result?.ok) throw new Error(result?.error || "Processing failed.");
  if (result.url) await chrome.downloads.download({ url: result.url, filename: result.filename });
  return { ok: true };
}

async function save(dataUrl, label, crop = null) {
  const s = await chrome.storage.local.get(DEFAULTS);
  const ext = s.imageFormat === "jpeg" ? "jpg" : s.imageFormat;
  return toOffscreen({ type: "OFFSCREEN_PROCESS_IMAGE", dataUrl, crop, caption: s.captureCaption,
    imageFormat: s.imageFormat, imageQuality: Number(s.imageQuality), filename: fileName(s, label, ext) });
}

/** Hover to highlight an element, click to capture its visible part. */
function pickElement() {
  return new Promise((resolve) => {
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;outline:2px solid #22b9ff;background:#22b9ff22";
    document.documentElement.append(box);
    const rect = (t) => { const r = t.getBoundingClientRect(), x = Math.max(0, r.left), y = Math.max(0, r.top);
      return { x, y, width: Math.min(innerWidth, r.right) - x, height: Math.min(innerHeight, r.bottom) - y, viewportWidth: innerWidth, viewportHeight: innerHeight }; };
    const move = (e) => { const r = rect(e.target); Object.assign(box.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` }); };
    const done = (value) => { removeEventListener("mousemove", move, true); removeEventListener("click", click, true); removeEventListener("keydown", key, true); box.remove(); setTimeout(() => resolve(value), 100); };
    const click = (e) => { e.preventDefault(); e.stopImmediatePropagation(); done(rect(e.target)); };
    const key = (e) => { if (e.key === "Escape") done(null); };
    addEventListener("mousemove", move, true); addEventListener("click", click, true); addEventListener("keydown", key, true);
  });
}

async function logError(message) {
  const { errorLog = [] } = await chrome.storage.local.get("errorLog");
  await chrome.storage.local.set({ errorLog: [...errorLog, `${new Date().toISOString()} ${message}`].slice(-50) });
}

chrome.commands.onCommand.addListener(async (command, tab) => {
  try {
    if (command === "capture-visible") await save(await grab(tab.windowId), "Visible");
    if (command === "capture-full") await captureFullPage(tab.id, tab.windowId);
    if (command === "capture-area") {
      const area = await selectPageArea(tab.id);
      if (area) await save(await grab(tab.windowId), "Selected-Area", area);
    }
  } catch (error) { await logError(error.message); chrome.action.setBadgeText({ text: "!" }); }
});

async function startOffscreenRecording(options) {
  const settings = await chrome.storage.local.get(DEFAULTS);
  const result = await toOffscreen({ type: "OFFSCREEN_START_RECORDING", settings, ...options });
  recordingActive = true;
  return result;
}

/** Scroll vertically and stitch. Runs here so closing the popup cannot stop it. */
async function captureFullPage(tabId, windowId) {
  const page = await inPage(tabId, () => ({ height: document.documentElement.scrollHeight, view: innerHeight, width: innerWidth, y: scrollY }));
  let canvas, context, scale;
  try {
    for (let y = 0; ; y += page.view) {
      const actual = await inPage(tabId, (top, hide) => {
        if (hide) for (const el of document.querySelectorAll("body *")) {
          if (["fixed", "sticky"].includes(getComputedStyle(el).position)) {
            el.dataset.cmjHidden = el.style.visibility; el.style.visibility = "hidden";
          }
        }
        scrollTo({ top, behavior: "instant" });
        return scrollY;
      }, y, y > 0);
      await sleep(Number((await chrome.storage.local.get(DEFAULTS)).scrollDelay));
      const bitmap = await createImageBitmap(await (await fetch(await grab(windowId))).blob());
      if (!canvas) {
        const ratio = bitmap.width / page.width;
        scale = ratio * Math.min(1, 30000 / (page.height * ratio), Math.sqrt(40e6 / (page.width * page.height * ratio * ratio)));
        canvas = new OffscreenCanvas(Math.round(page.width * scale), Math.round(page.height * scale));
        context = canvas.getContext("2d");
      }
      context.drawImage(bitmap, 0, Math.round(actual * scale), canvas.width, Math.round(page.view * scale));
      bitmap.close();
      if (y + page.view >= page.height) break;
    }
  } finally {
    await inPage(tabId, (top) => {
      for (const el of document.querySelectorAll("[data-cmj-hidden]")) { el.style.visibility = el.dataset.cmjHidden; delete el.dataset.cmjHidden; }
      scrollTo({ top, behavior: "instant" });
    }, page.y);
  }
  const blob = await canvas.convertToBlob({ type: "image/png" });
  const dataUrl = await new Promise((resolve) => { const f = new FileReader(); f.onload = () => resolve(f.result); f.readAsDataURL(blob); });
  return save(dataUrl, "Full-Page");
}

async function loaded(tabId) {
  for (let i = 0; i < 120; i++) { if ((await chrome.tabs.get(tabId)).status === "complete") return; await sleep(250); }
  throw new Error("A page took too long to load.");
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type?.startsWith("OFFSCREEN_")) return false;
  (async () => {
    const { tabId, windowId } = message;
    if (message.type === "CAPTURE_VISIBLE") return save(await grab(windowId), "Visible");
    if (message.type === "CAPTURE_FULL_PAGE") return captureFullPage(tabId, windowId);
    if (message.type === "CAPTURE_SELECTED_AREA") {
      const area = await selectPageArea(tabId);
      if (!area) throw new Error("Area selection cancelled or too small.");
      return save(await grab(windowId), "Selected-Area", area);
    }
    if (message.type === "CAPTURE_ELEMENT") {
      const area = await inPage(tabId, pickElement);
      if (!area) throw new Error("Element selection cancelled.");
      return save(await grab(windowId), "Element", area);
    }
    if (message.type === "CAPTURE_ALL_TABS") {
      const tabs = await chrome.tabs.query({ windowId });
      const original = tabs.find((t) => t.active);
      try {
        for (const t of tabs.filter((t) => t.url?.startsWith("http"))) {
          await chrome.tabs.update(t.id, { active: true });
          await save(await grab(windowId), `Tab-${t.id}`);
        }
      } finally { await chrome.tabs.update(original.id, { active: true }); }
      return { ok: true };
    }
    if (message.type === "CAPTURE_URLS") {
      for (const value of message.urls) {
        const url = new URL(value);
        if (!/^https?:$/.test(url.protocol)) throw new Error(`Unsupported URL: ${value}`);
        const t = await chrome.tabs.create({ url: url.href });
        try { await loaded(t.id); await save(await grab(t.windowId), "Batch"); }
        finally { await chrome.tabs.remove(t.id); }
      }
      return { ok: true };
    }
    if (message.type === "START_RECORDING") {
      return startOffscreenRecording({ streamId: message.streamId, source: message.source });
    }
    if (message.type === "REQUEST_SELECTED_AREA_RECORDING") {
      const area = await selectPageArea(message.tabId);
      if (!area) throw new Error("Area selection cancelled or too small.");
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: message.tabId });
      return startOffscreenRecording({ streamId, source: "tab", crop: area });
    }
    if (message.type === "REQUEST_DESKTOP_RECORDING") {
      const streamId = await new Promise((resolve, reject) => {
        chrome.desktopCapture.chooseDesktopMedia(["screen", "window"], (id) => {
          if (chrome.runtime.lastError || !id) reject(new Error(chrome.runtime.lastError?.message || "Screen selection cancelled."));
          else resolve(id);
        });
      });
      return startOffscreenRecording({ streamId, source: "desktop" });
    }
    if (message.type === "STOP_RECORDING") {
      const result = await toOffscreen({ type: "OFFSCREEN_STOP_RECORDING" });
      recordingActive = false;
      return result;
    }
    if (message.type === "GET_RECORDING_STATE") return { ok: true, recording: recordingActive };
    return { ok: false, error: "Unknown extension command." };
  })().then(sendResponse).catch((error) => { logError(error.message); sendResponse({ ok: false, error: error.message }); });
  return true;
});
