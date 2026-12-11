import { DEFAULTS, fileName, makePdf } from "./shared.js";
const $ = (id) => document.getElementById(id);
async function render() {
  const items = (await chrome.downloads.search({ orderBy: ["-startTime"], limit: 500 }))
    .filter((d) => d.byExtensionId === chrome.runtime.id && d.filename.toLowerCase().includes($("search").value.toLowerCase()));
  $("list").replaceChildren(...items.map((d) => {
    const li = document.createElement("li");
    li.append(d.filename.split(/[\\/]/).pop(), " ");
    for (const [label, action] of [["Show", () => chrome.downloads.show(d.id)], ["Delete", async () => {
      if (!confirm("Delete this file?")) return;
      await chrome.downloads.removeFile(d.id).catch(() => {});
      await chrome.downloads.erase({ id: d.id }); render();
    }]]) { const b = document.createElement("button"); b.textContent = label; b.onclick = action; li.append(b); }
    return li;
  }));
}
$("search").oninput = render;
$("pdf").onclick = async () => {
  try {
    const pages = [];
    for (const file of $("images").files) {
      const bitmap = await createImageBitmap(file);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), c = canvas.getContext("2d");
      c.fillStyle = "#fff"; c.fillRect(0, 0, bitmap.width, bitmap.height); c.drawImage(bitmap, 0, 0);
      const jpeg = new Uint8Array(await (await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 })).arrayBuffer());
      pages.push({ jpeg, width: bitmap.width, height: bitmap.height });
    }
    if (!pages.length) throw new Error("Choose at least one image.");
    const s = await chrome.storage.local.get(DEFAULTS);
    await chrome.downloads.download({ url: URL.createObjectURL(makePdf(pages)), filename: fileName(s, "Document", "pdf") });
    $("status").textContent = "PDF saved.";
  } catch (error) { $("status").textContent = error.message; }
};
render();
