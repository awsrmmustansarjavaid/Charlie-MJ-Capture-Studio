import { DEFAULTS, getSettings, applyTheme } from './shared.js';

const $ = (s) => document.querySelector(s);
const sections = [...document.querySelectorAll('section[data-tab]')];
const tabs = $('#tabs');
function show(name) {
  sections.forEach((s) => s.classList.toggle('on', s.dataset.tab === name));
  [...tabs.children].forEach((b) => b.classList.toggle('on', b.textContent === name));
  try { sessionStorage.setItem('tab', name); } catch { /* ignore */ }
}
for (const s of sections) {
  const b = document.createElement('button'); b.textContent = s.dataset.tab; b.onclick = () => show(s.dataset.tab); tabs.append(b);
}

const keys = Object.keys(DEFAULTS);
function fill(settings) {
  for (const k of keys) {
    const el = $('#' + k); if (!el) continue;
    if (el.type === 'checkbox') el.checked = !!settings[k]; else el.value = settings[k];
  }
  $('#qv').textContent = settings.quality;
}
function read() {
  const out = {};
  for (const k of keys) {
    const el = $('#' + k); if (!el) { out[k] = DEFAULTS[k]; continue; }
    if (el.type === 'checkbox') out[k] = el.checked;
    else if (el.type === 'number' || el.type === 'range') {
      const n = Number(el.value);
      out[k] = Number.isFinite(n) ? Math.max(Number(el.min) || 0, Math.min(Number(el.max) || n, n)) : DEFAULTS[k];
    } else out[k] = el.value.trim();
  }
  out.saveFolder = out.saveFolder.replace(/[\\:*?"<>|]/g, '-').replace(/^[./]+|[/]+$/g, '').slice(0, 80);
  if (!out.filenameTemplate) out.filenameTemplate = DEFAULTS.filenameTemplate;
  return out;
}
const say = (t) => { $('#status').textContent = t; setTimeout(() => { $('#status').textContent = ''; }, 2500); };

(async () => {
  const s = await getSettings();
  fill(s); applyTheme(s.theme);
  let first = sections[0].dataset.tab;
  try { first = sessionStorage.getItem('tab') || first; } catch { /* ignore */ }
  show(first);
  const cmds = await chrome.commands.getAll();
  const table = $('#shortcuts');
  for (const c of cmds.filter((c) => c.name !== '_execute_action')) {
    const tr = table.insertRow(); tr.insertCell().textContent = c.description; tr.insertCell().textContent = c.shortcut || 'Not set';
  }
})();

$('#quality').addEventListener('input', () => { $('#qv').textContent = $('#quality').value; });
$('#theme').addEventListener('change', () => applyTheme($('#theme').value));
$('#save').addEventListener('click', async () => { const v = read(); await chrome.storage.local.set(v); fill(v); applyTheme(v.theme); say('Settings saved.'); });
$('#reset').addEventListener('click', async () => { await chrome.storage.local.set(DEFAULTS); fill(DEFAULTS); applyTheme(DEFAULTS.theme); say('Defaults restored.'); });
$('#openShortcuts').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
$('#openHistory').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('history.html') }));
$('#clearHistory').addEventListener('click', async () => { await chrome.storage.local.set({ history: [] }); say('History cleared.'); });
