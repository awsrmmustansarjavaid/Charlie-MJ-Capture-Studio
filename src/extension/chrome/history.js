import { getSettings, applyTheme } from './shared.js';
const host = document.querySelector('#items');
getSettings().then((s) => applyTheme(s.theme));
async function render() {
  const { history = [] } = await chrome.storage.local.get({ history: [] });
  host.replaceChildren();
  if (!history.length) { host.textContent = 'No captures yet.'; host.className = 'empty'; return; }
  host.className = '';
  for (const item of history) {
    const row = document.createElement('div'); row.className = 'item';
    const meta = document.createElement('div'); meta.className = 'meta';
    const title = document.createElement('b'); title.textContent = item.filename;
    const date = document.createElement('small');
    const dim = item.width ? ` · ${item.width}×${item.height}px` : '';
    date.textContent = `${item.mode}${dim} · ${new Date(item.createdAt).toLocaleString()}`;
    meta.append(title, date);
    const open = document.createElement('button'); open.className = 'secondary'; open.style.flex = 'none'; open.textContent = 'Show in folder';
    open.onclick = () => chrome.downloads.show(item.id);
    row.append(meta, open); host.append(row);
  }
}
document.querySelector('#clear').onclick = async () => { await chrome.storage.local.set({ history: [] }); render(); };
render();
