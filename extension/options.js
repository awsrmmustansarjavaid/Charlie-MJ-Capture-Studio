import { DEFAULTS } from "./shared.js";
const $ = (id) => document.getElementById(id);
const say = (text) => { $("output").textContent = text; };
const key = (el) => el.type === "checkbox" ? "checked" : "value";
const saved = await chrome.storage.local.get(DEFAULTS);
const fields = Object.keys(DEFAULTS).map($);
for (const el of fields) el[key(el)] = saved[el.id];
$("save").onclick = async () => {
  const values = Object.fromEntries(fields.map((el) => [el.id, el[key(el)]]));
  values.imageQuality = Math.min(100, Math.max(50, Number(values.imageQuality) || 90));
  values.scrollDelay = Math.min(5000, Math.max(0, Number(values.scrollDelay) || 0));
  await chrome.storage.local.set(values); say("Saved.");
};
$("allowMic").onclick = () => navigator.mediaDevices.getUserMedia({ audio: true })
  .then((s) => { s.getTracks().forEach((t) => t.stop()); say("Microphone allowed."); }, (e) => say(e.message));
$("test").onclick = async () => {
  const { errorLog = [] } = await chrome.storage.local.get("errorLog");
  say([`Version ${chrome.runtime.getManifest().version}`, `Offscreen API: ${!!chrome.offscreen}`,
    `MP4 recording: ${MediaRecorder.isTypeSupported("video/mp4")}`,
    `All-sites access: ${await chrome.permissions.contains({ origins: ["<all_urls>"] })}`,
    "Recent errors:", ...errorLog].join("\n"));
};
