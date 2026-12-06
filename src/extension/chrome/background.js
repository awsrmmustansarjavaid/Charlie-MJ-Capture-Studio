// Capture engine. Runs in the service worker so a capture keeps going after the
// popup closes. Tiles are captured here and stitched in the offscreen document.
import { getSettings } from './shared.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RESTRICTED = /^(chrome|chrome-extension|edge|about|devtools|view-source|chrome-search|chrome-untrusted):/i;
let job = null;
let lastResult = null;

class Cancelled extends Error { constructor() { super('Capture cancelled.'); } }

// ------------------------------------------------------------------ helpers
function setProgress(pct, text) {
  if (!job) return;
  job.pct = Math.max(0, Math.min(100, Math.round(pct)));
  job.text = text;
  chrome.action.setBadgeBackgroundColor({ color: '#1679ef' }).catch(() => {});
  chrome.action.setBadgeText({ text: `${job.pct}%` }).catch(() => {});
}
function checkCancel() { if (job?.cancelled) throw new Cancelled(); }

async function ensureOffscreen() {
  try {
    await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['BLOBS'], justification: 'Stitch captured screenshot tiles into one image.' });
  } catch (e) {
    if (!/single offscreen|already exists/i.test(e.message)) throw e;
  }
}
async function off(action, payload = {}) {
  const res = await chrome.runtime.sendMessage({ target: 'offscreen', action, ...payload });
  if (!res?.ok) throw new Error(res?.error || 'The image stitcher failed.');
  return res;
}
async function P(tabId, name, args = []) {
  const [{ result } = {}] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (n, a) => window.__cmj[n](...a),
    args: [name, args]
  });
  return result;
}
async function inject(tab) {
  if (!tab?.id) throw new Error('No active tab found.');
  if (tab.url && RESTRICTED.test(tab.url)) throw new Error('Chrome does not allow extensions to capture this kind of page (browser pages, the Web Store and some PDF viewers).');
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  } catch (e) {
    if (tab.url?.startsWith('file:')) throw new Error('To capture local files, enable "Allow access to file URLs" for this extension in chrome://extensions.');
    throw new Error('This page cannot be captured: ' + (e.message || e));
  }
}

let lastShot = 0;
async function shot(tab, settings) {
  for (let i = 0; i < 8; i++) {
    checkCancel();
    const wait = lastShot + 560 - Date.now();
    if (wait > 0) await sleep(wait);
    const t = await chrome.tabs.get(tab.id);
    if (!t.active) throw new Error('Capture stopped because you switched to another tab. Stay on the page until it finishes.');
    try {
      const url = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      lastShot = Date.now();
      return url;
    } catch (e) {
      lastShot = Date.now();
      if (/MAX_CAPTURE|quota|rate/i.test(e.message || '')) { await sleep(800); continue; }
      throw e;
    }
  }
  throw new Error('Chrome kept rejecting screenshots (rate limit). Increase the scroll delay in Settings.');
}

async function bitmapSize(dataUrl) {
  const bmp = await createImageBitmap(await (await fetch(dataUrl)).blob());
  const size = { w: bmp.width, h: bmp.height };
  bmp.close();
  return size;
}

function planAxis(rs, rl, view, doc, overlap, cur) {
  const max = Math.max(0, doc - view);
  const re = rs + rl;
  const clamp = (v) => Math.max(0, Math.min(max, v));
  if (rl <= view) {
    if (rs >= cur && re <= cur + view) return [cur];
    return [clamp(Math.round(rs))];
  }
  const step = Math.max(50, view - overlap);
  const out = [];
  let p = rs;
  for (let guard = 0; guard < 5000; guard++) {
    const s = clamp(Math.round(p));
    if (out[out.length - 1] !== s) out.push(s);
    if (s + view >= re || s >= max) break;
    p += step;
  }
  return out;
}

function makeName(settings, tab, mode, part, count) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  let host = '';
  try { host = new URL(tab?.url || '').hostname; } catch { /* ignore */ }
  const clean = (s) => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim();
  const tokens = {
    title: clean(tab?.title || host || 'capture').slice(0, 70),
    mode,
    domain: clean(host || 'page'),
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`
  };
  let base = (settings.filenameTemplate || '{title}-{mode}-{date}-{time}').replace(/\{(\w+)\}/g, (_, k) => tokens[k] ?? '');
  base = clean(base).replace(/^\.+/, '').slice(0, 120) || 'capture';
  if (count > 1) base += `-part${part}of${count}`;
  const folder = clean(settings.saveFolder || '').replace(/^\.+/, '').slice(0, 80);
  return `${folder ? folder + '/' : ''}${base}.${settings.format}`;
}

async function waitDownload(id) {
  for (let i = 0; i < 600; i++) {
    const [d] = await chrome.downloads.search({ id });
    if (!d || d.state === 'complete') return;
    if (d.state === 'interrupted') throw new Error(d.error === 'USER_CANCELED' ? 'Save cancelled.' : 'Download failed: ' + d.error);
    await sleep(250);
  }
}

async function savePart(part, ctx) {
  const { settings, tab, mode, total } = ctx;
  const filename = makeName(settings, tab, mode, part.index + 1, part.count);
  const id = await chrome.downloads.download({ url: part.url, filename, saveAs: settings.saveAs && part.count === 1, conflictAction: 'uniquify' });
  await waitDownload(id);
  const { history = [] } = await chrome.storage.local.get({ history: [] });
  history.unshift({ id, filename, url: tab?.url || '', title: tab?.title || '', createdAt: new Date().toISOString(), mode, width: part.width, height: part.height });
  await chrome.storage.local.set({ history: history.slice(0, Math.max(1, settings.historyMax || 100)) });
  ctx.saved.push({ id, filename, width: part.width, height: part.height });
  if (settings.showAfter && ctx.saved.length === 1) chrome.downloads.show(id);
}

// ------------------------------------------------------------ capture engine
async function captureRegion({ tab, region, m, settings, mode, progressFrom = 30, progressTo = 95 }) {
  const overlap = Math.max(0, Math.min(settings.overlap, Math.floor(Math.min(m.ch, 400) / 2)));
  const doc = { w: m.docW, h: m.docH };
  region = { ...region };
  region.x = Math.max(0, Math.min(region.x, doc.w - 1));
  region.y = Math.max(0, Math.min(region.y, doc.h - 1));
  region.w = Math.max(1, Math.min(region.w, doc.w - region.x));
  region.h = Math.max(1, Math.min(region.h, doc.h - region.y));

  const xs = planAxis(region.x, region.w, m.cw, doc.w, overlap, m.sx);
  const ys = planAxis(region.y, region.h, m.ch, doc.h, overlap, m.sy);
  const total = xs.length * ys.length;
  const delay = Math.max(550, settings.scrollDelay);
  const ctx = { settings, tab, mode, saved: [] };
  const jobId = crypto.randomUUID();
  let begun = false;
  let scale = 0;

  try {
    let index = 0;
    for (let r = 0; r < ys.length; r++) {
      // Keep a fixed header only where the capture really starts at the top of the page,
      // and a fixed footer only where it really ends at the bottom; hide repeats elsewhere.
      const hideTop = !(r === 0 && ys[0] === 0);
      const hideBottom = !(r === ys.length - 1 && ys[r] >= doc.h - m.ch - 1);
      const hideMode = settings.hideSticky === 'never' || ys.length === 1 ? 'none'
        : hideTop && hideBottom ? 'all' : hideTop ? 'top' : hideBottom ? 'bottom' : 'none';
      for (let c = 0; c < xs.length; c++) {
        checkCancel();
        await P(tab.id, 'scrollTo', [xs[c], ys[r]]);
        await P(tab.id, 'hideFixed', [hideMode]);
        await sleep(delay);
        const a = await P(tab.id, 'metrics');
        const dataUrl = await shot(tab, settings);
        if (!begun) {
          const size = await bitmapSize(dataUrl);
          scale = size.w / m.iw;
          const outW = Math.round(region.w * scale), outH = Math.round(region.h * scale);
          await ensureOffscreen();
          await off('begin', { jobId, outW, outH, format: settings.format, quality: settings.quality });
          begun = true;
        }
        // Where the visible area sits in document coordinates (using the real scroll position).
        const ix0 = Math.max(a.sx, region.x), ix1 = Math.min(a.sx + a.cw, region.x + region.w);
        const iy0 = Math.max(a.sy, region.y), iy1 = Math.min(a.sy + a.ch, region.y + region.h);
        let finalizeAbove = null;
        if (c === xs.length - 1 && r + 1 < ys.length) finalizeAbove = Math.max(0, Math.round((Math.max(region.y, ys[r + 1]) - region.y) * scale) - 8);
        if (ix1 > ix0 && iy1 > iy0) {
          const res = await off('tile', {
            jobId, dataUrl, finalizeAbove,
            sx: Math.round((a.ox + (ix0 - a.sx)) * scale), sy: Math.round((a.oy + (iy0 - a.sy)) * scale),
            sw: Math.round((ix1 - ix0) * scale), sh: Math.round((iy1 - iy0) * scale),
            dx: Math.round((ix0 - region.x) * scale), dy: Math.round((iy0 - region.y) * scale)
          });
          for (const part of res.parts) await savePart(part, ctx);
        }
        index++;
        setProgress(progressFrom + (index / total) * (progressTo - progressFrom), `Capturing ${index} of ${total}…`);
      }
    }
    setProgress(progressTo, 'Finishing image…');
    const res = await off('end', { jobId });
    for (const part of res.parts) await savePart(part, ctx);
  } finally {
    await P(tab.id, 'hideFixed', ['none']).catch(() => {});
    if (begun) await off('release', { jobId }).catch(() => {});
  }
  return ctx.saved;
}

async function preload(tab, settings, m) {
  let pos = 0, h = m.docH, grow = 0;
  const step = Math.max(100, Math.round(m.ch * 0.8));
  for (let guard = 0; guard < 4000; guard++) {
    checkCancel();
    await P(tab.id, 'scrollTo', [0, pos]);
    await sleep(180);
    h = (await P(tab.id, 'metrics')).docH;
    setProgress(Math.min(28, (pos / Math.max(h, 1)) * 28), 'Loading page content…');
    if (h >= settings.maxHeight) break;
    if (pos + m.ch < h - 2) { pos += step; continue; }
    await sleep(400);
    const h2 = (await P(tab.id, 'metrics')).docH;
    if (h2 > h + 2) { grow++; if (grow > settings.infiniteLimit) break; pos += step; continue; }
    break;
  }
  await P(tab.id, 'scrollTo', [0, 0]);
  await sleep(250);
}

// ------------------------------------------------------------------- jobs
async function runJob(label, tab, fn) {
  if (job) throw new Error('Another capture is already running.');
  job = { id: crypto.randomUUID(), tabId: tab.id, mode: label, pct: 0, text: 'Starting…', cancelled: false };
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(() => {}), 20000);
  const settings = await getSettings();
  let saved = [];
  try {
    saved = await fn(settings);
    const n = saved.length;
    let text = n > 1 ? `Saved ${n} image parts (the page was too large for one image).` : 'Capture saved.';
    if (saved.truncated) text += ' The page was longer than the Maximum height setting, so the bottom was cut off.';
    lastResult = { ok: true, time: Date.now(), text, files: saved };
    if (settings.notify) {
      chrome.notifications.create({ type: 'basic', iconUrl: 'assets/icons/icon128.png', title: 'Capture saved', message: saved[0]?.filename || 'Done' });
    }
  } catch (e) {
    const cancelled = e instanceof Cancelled || /cancel/i.test(e?.message || '');
    lastResult = { ok: false, time: Date.now(), text: cancelled ? 'Capture cancelled.' : (e?.message || 'Capture failed.') };
    if (!cancelled && settings.notify) {
      chrome.notifications.create({ type: 'basic', iconUrl: 'assets/icons/icon128.png', title: 'Capture failed', message: lastResult.text });
    }
  } finally {
    clearInterval(keepAlive);
    if (job.touched) await P(tab.id, 'cleanup', []).catch(() => {});
    job = null;
    chrome.action.setBadgeText({ text: '' }).catch(() => {});
  }
  return lastResult;
}

const startVisible = (tab) => runJob('visible', tab, async (settings) => {
  if (!tab.id) throw new Error('No active tab found.');
  setProgress(10, 'Capturing visible area…');
  const dataUrl = await shot(tab, settings);
  const size = await bitmapSize(dataUrl);
  const jobId = crypto.randomUUID();
  await ensureOffscreen();
  await off('begin', { jobId, outW: size.w, outH: size.h, format: settings.format, quality: settings.quality });
  const ctx = { settings, tab, mode: 'visible', saved: [] };
  try {
    const t = await off('tile', { jobId, dataUrl, sx: 0, sy: 0, sw: size.w, sh: size.h, dx: 0, dy: 0 });
    for (const p of t.parts) await savePart(p, ctx);
    const e = await off('end', { jobId });
    for (const p of e.parts) await savePart(p, ctx);
  } finally { await off('release', { jobId }).catch(() => {}); }
  return ctx.saved;
});

const startEntire = (tab) => runJob('entire', tab, async (settings) => {
  await inject(tab);
  job.touched = true;
  setProgress(1, 'Preparing page…');
  let m = await P(tab.id, 'init', [{ entire: true }]);
  if (settings.loadLazy) { await preload(tab, settings, m); m = await P(tab.id, 'metrics'); }
  const truncated = m.docH > settings.maxHeight;
  const region = { x: 0, y: 0, w: m.docW, h: Math.min(m.docH, settings.maxHeight) };
  await P(tab.id, 'scrollTo', [0, 0]);
  await sleep(200);
  m = await P(tab.id, 'metrics');
  const saved = await captureRegion({ tab, region, m, settings, mode: 'entire' });
  if (truncated) saved.truncated = true;
  return saved;
});

const startCustomCapture = (tab, rect, toBottom) => runJob('custom', tab, async (settings) => {
  job.touched = true;
  setProgress(1, 'Preparing selection…');
  let m = await P(tab.id, 'init', [{ entire: false }]);
  const region = { ...rect };
  if (toBottom) {
    if (settings.loadLazy) { await preload(tab, settings, m); }
    m = await P(tab.id, 'metrics');
    region.h = Math.min(m.docH, settings.maxHeight + region.y) - region.y;
  }
  await sleep(150);
  m = await P(tab.id, 'metrics');
  return captureRegion({ tab, region, m, settings, mode: toBottom ? 'custom-scroll' : 'custom' });
});

async function startCustomSelector(tab) {
  await inject(tab);
  const settings = await getSettings();
  await P(tab.id, 'startSelector', [{ toBottomDefault: settings.customToBottomDefault }]);
}

async function startMode(mode, tab) {
  if (job) throw new Error('Another capture is already running.');
  if (mode === 'visible') { startVisible(tab); }
  else if (mode === 'entire') { startEntireSafe(tab); }
  else if (mode === 'custom') { await startCustomSelector(tab); }
  else throw new Error('Unknown capture mode.');
}
// Entire/visible return promises that settle with the result; errors are reported through lastResult.
function startEntireSafe(tab) { startEntire(tab).catch(() => {}); }

// ---------------------------------------------------------------- messaging
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.target === 'offscreen') return false;
  (async () => {
    switch (msg?.type) {
      case 'start': {
        const tab = await chrome.tabs.get(msg.tabId);
        lastResult = null;
        await startMode(msg.mode, tab);
        return { ok: true };
      }
      case 'custom-capture':
        lastResult = null;
        startCustomCapture(sender.tab, msg.rect, msg.toBottom).catch(() => {});
        return { ok: true };
      case 'cancel':
        if (job) job.cancelled = true;
        return { ok: true };
      case 'status':
        return { running: !!job, pct: job?.pct || 0, text: job?.text || '', mode: job?.mode || '', last: lastResult };
      default:
        return { ok: false };
    }
  })().then(sendResponse).catch((e) => sendResponse({ ok: false, error: e?.message || String(e) }));
  return true;
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  const map = { 'capture-visible': 'visible', 'capture-entire': 'entire', 'capture-custom': 'custom' };
  const mode = map[command];
  if (!mode) return;
  try {
    if (!tab?.id) tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
    await startMode(mode, tab);
  } catch (e) {
    chrome.notifications.create({ type: 'basic', iconUrl: 'assets/icons/icon128.png', title: 'Capture failed', message: e.message });
  }
});
