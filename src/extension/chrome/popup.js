const statusText = document.querySelector("#status");
const controls = [...document.querySelectorAll("button")];
const recordingStart = document.querySelector("#startRecording");
const recordingStop = document.querySelector("#stopRecording");
const captionInput = document.querySelector("#captureCaption");

/** Display an accessible status message in the extension popup. */
function setStatus(message) { statusText.textContent = message; }

/** Keep controls consistent while an operation is in progress. */
function setBusy(isBusy) {
  controls.forEach((control) => {
    if (control !== recordingStop && control.id !== "openSettings") control.disabled = isBusy;
  });
}

/** Produce a filesystem-safe timestamp for output filenames. */
function timestamp() {
  return new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
}

/** Read the user's current caption preference. */
async function getCaption() {
  const { captureCaption = "" } = await chrome.storage.local.get("captureCaption");
  return captionInput.value.trim() || captureCaption;
}

/** Store a caption and send the image processing request to the offscreen page. */
async function processImage(dataUrl, options = {}) {
  const settings = await chrome.storage.local.get({ filenamePrefix: "Charlie-MJ-Captures", imageFormat: "png", imageQuality: 90 });
  const extension = settings.imageFormat === "jpeg" ? "jpg" : "png";
  const filename = options.filename || `${settings.filenamePrefix}/${options.label || "Capture"}-${timestamp()}.${extension}`;
  const response = await chrome.runtime.sendMessage({
    type: "PROCESS_CAPTURE_IMAGE", dataUrl, caption: await getCaption(), filename,
    crop: options.crop || null, imageFormat: settings.imageFormat, imageQuality: Number(settings.imageQuality)
  });
  if (!response?.ok) throw new Error(response?.error || "Image processing failed.");
}

/** Capture the visible viewport and apply the configured caption. */
async function captureVisible(tabId, label = "Visible") {
  const tab = await chrome.tabs.get(tabId);
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  await processImage(image, { label });
}

/** Wait for a newly navigated batch tab to finish loading. */
function waitForTabLoad(tabId, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(onUpdated);
      reject(new Error("The page did not finish loading before the timeout."));
    }, timeoutMs);
    function onUpdated(updatedTabId, changeInfo) {
      if (updatedTabId === tabId && changeInfo.status === "complete") {
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(onUpdated);
        resolve();
      }
    }
    chrome.tabs.onUpdated.addListener(onUpdated);
  });
}

/**
 * Scroll and stitch a long page. The original page position is restored even
 * when capture fails, and the final image receives the selected caption.
 */
async function captureFullPage(tabId) {
  const [{ result: page }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => ({
      width: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0, window.innerWidth),
      height: Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0, window.innerHeight),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      devicePixelRatio: window.devicePixelRatio || 1
    })
  });
  if (!page?.width || !page?.height || !page.viewportWidth || !page.viewportHeight) {
    throw new Error("The webpage dimensions could not be determined.");
  }

  const positions = (total, viewport) => {
    const maximum = Math.max(0, total - viewport);
    const values = [];
    for (let offset = 0; offset < maximum; offset += viewport) values.push(offset);
    if (!values.length || values[values.length - 1] !== maximum) values.push(maximum);
    return [...new Set(values)];
  };
  const xPositions = positions(page.width, page.viewportWidth);
  const yPositions = positions(page.height, page.viewportHeight);

  // Bound output dimensions to avoid browser canvas allocation failures on
  // very long pages while retaining the highest practical resolution.
  const pixelBudget = 80_000_000;
  const maxDimension = 30_000;
  const scale = Math.min(
    1.5,
    Math.max(1, Math.min(2, page.devicePixelRatio)),
    Math.sqrt(pixelBudget / (page.width * page.height)),
    maxDimension / page.width,
    maxDimension / page.height
  );
  if (!Number.isFinite(scale) || scale < 0.1) {
    throw new Error("This webpage is too large to capture as one image. Try capturing smaller sections.");
  }
  const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(page.width * scale)), Math.max(1, Math.ceil(page.height * scale)));
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("The browser could not allocate the full-page image canvas.");

  const tab = await chrome.tabs.get(tabId);
  try {
    for (const y of yPositions) {
      for (const x of xPositions) {
        const [{ result: position }] = await chrome.scripting.executeScript({
          target: { tabId }, args: [x, y],
          func: async (targetX, targetY) => {
            window.scrollTo({ left: targetX, top: targetY, behavior: "instant" });
            // Wait for layout and paint after scrolling (including lazy content).
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            await new Promise((resolve) => setTimeout(resolve, 180));
            return { x: window.scrollX, y: window.scrollY };
          }
        });
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
        const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
        const dx = Math.round((position?.x ?? x) * scale);
        const dy = Math.round((position?.y ?? y) * scale);
        const drawWidth = Math.min(Math.ceil(page.viewportWidth * scale), canvas.width - dx);
        const drawHeight = Math.min(Math.ceil(page.viewportHeight * scale), canvas.height - dy);
        if (drawWidth > 0 && drawHeight > 0) {
          context.drawImage(bitmap, 0, 0, bitmap.width, bitmap.height, dx, dy, drawWidth, drawHeight);
        }
        bitmap.close();
      }
    }
  } finally {
    await chrome.scripting.executeScript({ target: { tabId }, args: [page.scrollX, page.scrollY],
      func: (scrollX, scrollY) => window.scrollTo({ left: scrollX, top: scrollY, behavior: "instant" })
    }).catch(() => {});
  }

  const blob = await canvas.convertToBlob({ type: "image/png" });
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  await processImage(dataUrl, { label: "Full-Page" });
}

/** Execute a popup action with common progress and error handling. */
async function runCapture(label, operation) {
  setBusy(true); setStatus(`${label}…`);
  try { await operation(); setStatus(`${label} completed. Check your Downloads folder.`); }
  catch (error) { setStatus(error instanceof Error ? error.message : `${label} failed.`); }
  finally { setBusy(false); }
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.windowId) throw new Error("No capturable active tab was found.");
  return tab;
}

document.querySelector("#openSettings").addEventListener("click", () => chrome.runtime.openOptionsPage());
captionInput.addEventListener("change", () => chrome.storage.local.set({ captureCaption: captionInput.value.trim() }));
chrome.storage.local.get("captureCaption").then(({ captureCaption = "" }) => { captionInput.value = captureCaption; });

document.querySelector("#captureVisible").addEventListener("click", () => runCapture("Visible-area capture", async () => {
  const tab = await activeTab(); await captureVisible(tab.id);
}));

document.querySelector("#captureFullPage").addEventListener("click", () => runCapture("Full-page capture", async () => {
  const tab = await activeTab(); await captureFullPage(tab.id);
}));

document.querySelector("#captureArea").addEventListener("click", () => runCapture("Custom-area capture", async () => {
  const tab = await activeTab();
  setStatus("Select a rectangle on the webpage. Press Escape to cancel.");
  const response = await chrome.runtime.sendMessage({ type: "CAPTURE_SELECTED_AREA", tabId: tab.id, windowId: tab.windowId });
  if (!response?.ok) throw new Error(response?.error || "Area capture was cancelled.");
}));

document.querySelector("#captureAllTabs").addEventListener("click", () => runCapture("All-tabs capture", async () => {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const active = await activeTab();
  try {
    for (const tab of tabs.filter((item) => item.id && item.url?.startsWith("http"))) {
      await chrome.tabs.update(tab.id, { active: true });
      await new Promise((resolve) => setTimeout(resolve, 300));
      await captureVisible(tab.id, `Tab-${tab.id}`);
    }
  } finally { await chrome.tabs.update(active.id, { active: true }); }
}));

document.querySelector("#captureUrls").addEventListener("click", () => runCapture("URL batch capture", async () => {
  const urls = document.querySelector("#urlList").value.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  if (!urls.length) throw new Error("Enter at least one URL.");
  const createdTabs = [];
  try {
    for (const value of urls) {
      const url = new URL(value);
      if (!/^https?:$/.test(url.protocol)) throw new Error(`Unsupported URL: ${value}`);
      const tab = await chrome.tabs.create({ url: url.href, active: true });
      createdTabs.push(tab.id); await waitForTabLoad(tab.id); await captureVisible(tab.id, "Batch");
    }
  } finally { for (const tabId of createdTabs) await chrome.tabs.remove(tabId).catch(() => {}); }
}));

async function beginRecording(kind) {
  const tab = await activeTab();
  let streamId;
  if (kind === "tab") {
    streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
  } else {
    const response = await chrome.runtime.sendMessage({ type: "REQUEST_DESKTOP_RECORDING" });
    if (!response?.ok) throw new Error(response?.error || "Screen recording could not start.");
    recordingStart.disabled = true;
    document.querySelector("#startScreenRecording").disabled = true;
    recordingStop.disabled = false;
    setStatus("Recording selected screen/window. Use Stop to save.");
    return;
  }
  const response = await chrome.runtime.sendMessage({ type: "START_RECORDING", streamId, source: kind });
  if (!response?.ok) throw new Error(response?.error || "Recording could not start.");
  recordingStart.disabled = true;
  document.querySelector("#startAreaRecording").disabled = true;
  document.querySelector("#startScreenRecording").disabled = true;
  recordingStop.disabled = false;
  setStatus(kind === "tab" ? "Recording browser tab. Use Stop to save." : "Recording selected screen/window. Use Stop to save.");
}

recordingStart.addEventListener("click", () => beginRecording("tab").catch((error) => setStatus(error.message)));
document.querySelector("#startAreaRecording").addEventListener("click", async () => {
  try {
    const tab = await activeTab();
    setStatus("Select the webpage area to record. Press Escape to cancel.");
    const response = await chrome.runtime.sendMessage({ type: "REQUEST_SELECTED_AREA_RECORDING", tabId: tab.id });
    if (!response?.ok) throw new Error(response?.error || "Selected-area recording could not start.");
    recordingStart.disabled = true; document.querySelector("#startAreaRecording").disabled = true;
    document.querySelector("#startScreenRecording").disabled = true; recordingStop.disabled = false;
    setStatus("Recording selected webpage area. Use Stop to save.");
  } catch (error) { setStatus(error.message || "Selected-area recording failed."); }
});
document.querySelector("#startScreenRecording").addEventListener("click", () => beginRecording("desktop").catch((error) => setStatus(error.message)));
recordingStop.addEventListener("click", async () => {
  try {
    const response = await chrome.runtime.sendMessage({ type: "STOP_RECORDING" });
    if (!response?.ok) throw new Error(response?.error || "Could not stop recording.");
    setStatus("Recording saved to Downloads.");
  } catch (error) { setStatus(error.message); }
  finally {
    recordingStart.disabled = false;
    document.querySelector("#startAreaRecording").disabled = false;
    document.querySelector("#startScreenRecording").disabled = false;
    recordingStop.disabled = true;
  }
});

chrome.runtime.sendMessage({ type: "GET_RECORDING_STATE" }).then((state) => {
  if (state?.recording) { recordingStart.disabled = true; document.querySelector("#startAreaRecording").disabled = true; document.querySelector("#startScreenRecording").disabled = true; recordingStop.disabled = false; setStatus("A recording is active. Stop it here when finished."); }
}).catch(() => {});
