const form = document.querySelector("#settingsForm");
const status = document.querySelector("#saveStatus");
const defaults = {
  captureCaption: "", filenamePrefix: "Charlie-MJ-Captures", imageFormat: "png",
  imageQuality: 90, frameRate: "30", recordingQuality: "high"
};

/** Apply stored values to the settings form without injecting HTML. */
async function loadSettings() {
  const stored = await chrome.storage.local.get(defaults);
  for (const [key, value] of Object.entries(stored)) {
    const control = form.elements.namedItem(key);
    if (!control) continue;
    if (control.type === "checkbox") control.checked = Boolean(value);
    else control.value = value;
  }
  document.querySelector("#qualityValue").value = `${form.elements.imageQuality.value}%`;
}

form.elements.imageQuality.addEventListener("input", (event) => {
  document.querySelector("#qualityValue").value = `${event.target.value}%`;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const settings = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const control = form.elements.namedItem(key);
    settings[key] = control.type === "checkbox" ? control.checked : control.value;
  }
  settings.imageQuality = Number(settings.imageQuality);
  settings.filenamePrefix = String(settings.filenamePrefix).replace(/[<>:"/\\|?*]/g, "-").trim() || defaults.filenamePrefix;
  await chrome.storage.local.set(settings);
  status.textContent = "Settings saved on this device.";
});

document.querySelector("#resetSettings").addEventListener("click", async () => {
  await chrome.storage.local.set(defaults);
  await loadSettings();
  status.textContent = "Default settings restored.";
});

loadSettings();
