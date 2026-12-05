const statusText = document.querySelector("#status");
const controls = [...document.querySelectorAll("button")];
const recordingStart = document.querySelector("#startRecording");
const recordingStop = document.querySelector("#stopRecording");

/** Updates the popup status without injecting page-provided markup. */
function setStatus(message) {
  statusText.textContent = message;
}

/** Disables capture controls while a multi-step operation is running. */
function setBusy(isBusy) {
  controls.forEach((control) => {
    if (control !== recordingStop) control.disabled = isBusy;
  });
}

/** Creates a filesystem-safe timestamp for exported capture names. */
function timestamp() {
  return new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
}

/** Saves a data URL through Chrome's download manager. */
async function saveDataUrl(dataUrl, filename) {
  await chrome.downloads.download({ url: dataUrl, filename, saveAs: true });
}

/** Captures the currently visible browser viewport. */
async function captureVisible(tabId, label = "Visible") {
  const tab = await chrome.tabs.get(tabId);
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  await saveDataUrl(image, `Charlie-MJ-Captures/${label}-${timestamp()}.png`);
}

/** Waits until a tab finishes loading, with a bounded timeout. */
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
 * Captures a long webpage by scrolling in viewport-sized steps and stitching
 * the viewport images in an extension-owned canvas. The original scroll
 * position is restored even when an individual capture fails.
 */
async function captureFullPage(tabId) {
  const [{ result: page }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => ({
      width: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0),
      height: Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight ?? 0),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      scrollX: window.scrollX,
      scrollY: window.scrollY
    })
  });

  const tab = await chrome.tabs.get(tabId);
  const scale = Math.max(1, Math.min(2, page.width / page.viewportWidth));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(page.width * scale);
  canvas.height = Math.ceil(page.height * scale);
  const context = canvas.getContext("2d", { alpha: false });
  const positions = [];

  for (let y = 0; y < page.height; y += page.viewportHeight) {
    for (let x = 0; x < page.width; x += page.viewportWidth) {
      positions.push({ x, y });
    }
  }

  try {
    for (const position of positions) {
      await chrome.scripting.executeScript({
        target: { tabId },
        args: [position.x, position.y],
        func: (x, y) => window.scrollTo(x, y)
      });
      await new Promise((resolve) => setTimeout(resolve, 180));

      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
      const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
      const destinationX = Math.round(position.x * scale);
      const destinationY = Math.round(position.y * scale);
      const visibleWidth = Math.min(bitmap.width, canvas.width - destinationX);
      const visibleHeight = Math.min(bitmap.height, canvas.height - destinationY);
      context.drawImage(bitmap, 0, 0, visibleWidth, visibleHeight,
        destinationX, destinationY, visibleWidth, visibleHeight);
      bitmap.close();
    }
  } finally {
    await chrome.scripting.executeScript({
      target: { tabId },
      args: [page.scrollX, page.scrollY],
      func: (x, y) => window.scrollTo(x, y)
    });
  }

  const image = canvas.toDataURL("image/png");
  await saveDataUrl(image, `Charlie-MJ-Captures/Full-Page-${timestamp()}.png`);
}

/** Runs a capture operation with consistent progress and error handling. */
async function runCapture(label, operation) {
  setBusy(true);
  setStatus(`${label}…`);
  try {
    await operation();
    setStatus(`${label} completed. Check your Downloads folder.`);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : `${label} failed.`);
  } finally {
    setBusy(false);
  }
}

document.querySelector("#captureVisible").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await runCapture("Visible-area capture", () => captureVisible(tab.id));
});

document.querySelector("#captureFullPage").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await runCapture("Full-page capture", () => captureFullPage(tab.id));
});

document.querySelector("#captureAllTabs").addEventListener("click", async () => {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await runCapture("All-tabs capture", async () => {
    try {
      for (const tab of tabs.filter((item) => item.id && item.url?.startsWith("http"))) {
        await chrome.tabs.update(tab.id, { active: true });
        await new Promise((resolve) => setTimeout(resolve, 250));
        await captureVisible(tab.id, `Tab-${tab.id}`);
      }
    } finally {
      if (activeTab?.id) await chrome.tabs.update(activeTab.id, { active: true });
    }
  });
});

document.querySelector("#captureUrls").addEventListener("click", async () => {
  const urls = document.querySelector("#urlList").value
    .split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
  if (!urls.length) return setStatus("Enter at least one URL.");

  await runCapture(`Batch capture (${urls.length} URLs)`, async () => {
    const createdTabs = [];
    try {
      for (const value of urls) {
        const url = new URL(value);
        if (!/^https?:$/.test(url.protocol)) throw new Error(`Unsupported URL: ${value}`);
        const tab = await chrome.tabs.create({ url: url.href, active: true });
        createdTabs.push(tab.id);
        await waitForTabLoad(tab.id);
        await captureVisible(tab.id, "Batch");
      }
    } finally {
      for (const tabId of createdTabs) await chrome.tabs.remove(tabId).catch(() => {});
    }
  });
});

recordingStart.addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
    await chrome.runtime.sendMessage({ type: "START_TAB_RECORDING", streamId });
    recordingStart.disabled = true;
    recordingStop.disabled = false;
    setStatus("Recording this tab. Keep the browser open; use Stop to save.");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Could not start tab recording.");
  }
});

recordingStop.addEventListener("click", async () => {
  try {
    await chrome.runtime.sendMessage({ type: "STOP_TAB_RECORDING" });
    recordingStart.disabled = false;
    recordingStop.disabled = true;
    setStatus("Recording saved through Chrome downloads.");
  } catch (error) {
    setStatus(error instanceof Error ? error.message : "Could not stop recording.");
  }
});
