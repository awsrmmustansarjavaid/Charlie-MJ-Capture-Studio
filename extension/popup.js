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
captionInput.addEventListener("input", () => chrome.storage.local.set({ captureCaption: captionInput.value.trim() }));
chrome.storage.local.get("captureCaption").then(({ captureCaption = "" }) => { captionInput.value = captureCaption; });

async function send(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response?.ok) throw new Error(response?.error || "The operation failed.");
}
async function allSites() {
  if (!await chrome.permissions.request({ origins: ["<all_urls>"] })) throw new Error("Site access is needed to capture several tabs.");
}
const on = (id, label, op) => document.querySelector(id).addEventListener("click", () => runCapture(label, op));
for (const [id, label, type] of [["#captureVisible", "Visible-area capture", "CAPTURE_VISIBLE"], ["#captureFullPage", "Full-page capture", "CAPTURE_FULL_PAGE"], ["#captureArea", "Custom-area capture", "CAPTURE_SELECTED_AREA"], ["#captureElement", "Element capture", "CAPTURE_ELEMENT"]]) {
  on(id, label, async () => { const tab = await activeTab(); await send({ type, tabId: tab.id, windowId: tab.windowId }); });
}
on("#captureAllTabs", "All-tabs capture", async () => { await allSites(); await send({ type: "CAPTURE_ALL_TABS", windowId: (await activeTab()).windowId }); });
on("#captureUrls", "URL batch capture", async () => {
  const urls = document.querySelector("#urlList").value.split(/\r?\n/).map((v) => v.trim()).filter(Boolean);
  if (!urls.length) throw new Error("Enter at least one URL.");
  await allSites(); await send({ type: "CAPTURE_URLS", urls });
});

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

document.querySelector("#openLibrary").addEventListener("click", () => chrome.tabs.create({ url: "library.html" }));
chrome.action.setBadgeText({ text: "" });
