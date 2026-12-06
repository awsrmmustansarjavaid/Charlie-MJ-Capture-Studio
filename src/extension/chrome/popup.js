import { getSettings, applyTheme } from './shared.js';

const $ = (s) => document.querySelector(s);
const statusText = $('#status');
const setStatus = (msg, cls = '') => { statusText.textContent = msg; statusText.className = cls; };
let polling = 0;

async function tick() {
  const s = await chrome.runtime.sendMessage({ type: 'status' });
  const running = !!s?.running;
  $('#capture').disabled = running;
  $('#bar').style.display = running ? 'block' : 'none';
  $('#cancel').style.display = running ? 'block' : 'none';
  if (running) {
    $('#fill').style.width = `${s.pct}%`;
    setStatus(`${s.text} (${s.pct}%)`);
  } else if (polling) {
    clearInterval(polling); polling = 0;
    if (s?.last) setStatus(s.last.text, s.last.ok ? 'ok' : 'err');
  }
}
function startPolling() { if (!polling) polling = setInterval(tick, 350); tick(); }

(async () => {
  const settings = await getSettings();
  applyTheme(settings.theme);
  $('#mode').value = settings.defaultMode;
  const s = await chrome.runtime.sendMessage({ type: 'status' });
  if (s?.running) startPolling();
  else if (s?.last && Date.now() - s.last.time < 60000) setStatus(s.last.text, s.last.ok ? 'ok' : 'err');
})();

$('#capture').addEventListener('click', async () => {
  const mode = $('#mode').value;
  try {
    const tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
    if (!tab?.id) throw new Error('No active tab found.');
    setStatus(mode === 'custom' ? 'Opening selector on the page…' : 'Starting…');
    const res = await chrome.runtime.sendMessage({ type: 'start', mode, tabId: tab.id });
    if (!res?.ok) throw new Error(res?.error || 'Capture failed.');
    if (mode === 'custom') { window.close(); return; }
    startPolling();
  } catch (e) {
    setStatus(e?.message || 'Capture failed.', 'err');
  }
});
$('#cancel').addEventListener('click', () => chrome.runtime.sendMessage({ type: 'cancel' }));
$('#settings').onclick = $('#openSettings').onclick = () => chrome.runtime.openOptionsPage();
$('#history').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
