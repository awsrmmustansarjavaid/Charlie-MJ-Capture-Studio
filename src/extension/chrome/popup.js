const $ = (selector) => document.querySelector(selector);
const captureButton = $('#capture');
const statusText = $('#status');
const setStatus = (message) => { statusText.textContent = message; };

async function getSettings() {
  return chrome.storage.local.get({ saveFolder: 'Charlie-MJ-Capture-Studio', format: 'png' });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const stamp = () => new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-');

async function saveDataUrl(dataUrl, mode, tab) {
  const settings = await getSettings();
  const safeTitle = (tab?.title || 'capture').replace(/[\\/:*?"<>|]/g, '_').slice(0, 70);
  const filename = `${settings.saveFolder}/${safeTitle}-${mode}-${stamp()}.${settings.format}`;
  const id = await chrome.downloads.download({ url: dataUrl, filename, saveAs: false, conflictAction: 'uniquify' });
  const { history = [] } = await chrome.storage.local.get({ history: [] });
  history.unshift({ id, filename, url: tab?.url || '', title: safeTitle, createdAt: new Date().toISOString(), mode });
  await chrome.storage.local.set({ history: history.slice(0, 100) });
}

async function getPageMetrics(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const root = document.documentElement;
      const body = document.body;
      return {
        width: Math.max(root.scrollWidth, root.clientWidth, body?.scrollWidth || 0),
        height: Math.max(root.scrollHeight, root.clientHeight, body?.scrollHeight || 0),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        oldX: window.scrollX,
        oldY: window.scrollY
      };
    }
  });
  if (!result || result.width < 1 || result.height < 1 || result.viewportWidth < 1 || result.viewportHeight < 1) {
    throw new Error('The webpage dimensions could not be detected.');
  }
  return result;
}

async function scrollPage(tabId, x, y) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: ({ left, top }) => {
      window.scrollTo({ left, top, behavior: 'instant' });
      return { x: window.scrollX, y: window.scrollY };
    },
    args: [{ left: x, top: y }]
  });
  return result;
}

function canvasToPng(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (!blob) return reject(new Error('The browser could not create the final image.'));
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('The final image could not be read.'));
    reader.readAsDataURL(blob);
  }, 'image/png'));
}

async function captureVisible(tab) {
  const image = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  await saveDataUrl(image, 'visible', tab);
}

// Capture overlapping viewport tiles and place them at their actual scroll offsets.
// Using the captured image's real pixel scale avoids gaps on HiDPI displays.
async function captureEntire(tab) {
  const metrics = await getPageMetrics(tab.id);
  const firstImage = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  const firstBitmap = await createImageBitmap(await (await fetch(firstImage)).blob());
  const scaleX = firstBitmap.width / metrics.viewportWidth;
  const scaleY = firstBitmap.height / metrics.viewportHeight;
  firstBitmap.close();

  const outputWidth = Math.ceil(metrics.width * scaleX);
  const outputHeight = Math.ceil(metrics.height * scaleY);
  if (metrics.width * metrics.height > 100_000_000 || outputWidth > 30000 || outputHeight > 30000) {
    throw new Error('This page is too large to stitch safely into one browser image. Try a smaller page or Visible capture.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Could not create the image canvas.');

  const stepX = Math.max(1, metrics.viewportWidth - 80);
  const stepY = Math.max(1, metrics.viewportHeight - 100);
  const positions = (total, viewport, step) => {
    const values = [];
    const last = Math.max(0, total - viewport);
    for (let value = 0; value < last; value += step) values.push(value);
    if (values.at(-1) !== last) values.push(last);
    return [...new Set(values)];
  };

  try {
    for (const y of positions(metrics.height, metrics.viewportHeight, stepY)) {
      for (const x of positions(metrics.width, metrics.viewportWidth, stepX)) {
        const actual = await scrollPage(tab.id, x, y);
        await sleep(650);
        const shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
        bitmap = await createImageBitmap(await (await fetch(shot)).blob());
        context.drawImage(bitmap, Math.round(actual.x * scaleX), Math.round(actual.y * scaleY));
        bitmap.close();
      }
    }
  } finally {
    await scrollPage(tab.id, metrics.oldX, metrics.oldY).catch(() => {});
  }
  return canvasToPng(canvas);
}

async function startCustomSelection(tab) {
  const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  await chrome.storage.session.set({
    selectionImage: screenshot,
    selectionTabId: tab.id,
    selectionWindowId: tab.windowId,
    selectionPageUrl: tab.url || '',
    selectionPageTitle: tab.title || 'capture'
  });
  const selectorTab = await chrome.tabs.create({ url: chrome.runtime.getURL('selection.html'), active: false });
  await chrome.storage.session.set({ selectionUiTabId: selectorTab.id });
  await chrome.tabs.update(selectorTab.id, { active: true });
}

captureButton.addEventListener('click', async () => {
  captureButton.disabled = true;
  try {
    const tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
    if (!tab?.id || !tab.windowId) throw new Error('No active tab found.');
    const mode = $('#mode').value;
    setStatus(mode === 'visible' ? 'Capturing visible area…' : mode === 'entire' ? 'Scrolling and capturing the entire page…' : 'Opening custom region selector…');

    if (mode === 'visible') {
      await captureVisible(tab);
      setStatus('Visible capture saved.');
    } else if (mode === 'entire') {
      const image = await captureEntire(tab);
      await saveDataUrl(image, 'entire', tab);
      setStatus('Full-page capture saved.');
    } else {
      await startCustomSelection(tab);
      setStatus('Select a region in the new tab.');
    }
  } catch (error) {
    setStatus(error?.message || 'Capture failed.');
  } finally {
    captureButton.disabled = false;
  }
});

$('#settings').onclick = $('#openSettings').onclick = () => chrome.runtime.openOptionsPage();
$('#history').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
