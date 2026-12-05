const canvas = document.querySelector('#image');
const context = canvas.getContext('2d');
const selectionBox = document.querySelector('#selection');
const status = document.querySelector('#selection-status');
let startPoint = null;
let endPoint = null;
let displayScaleX = 1;
let displayScaleY = 1;
let originalImage = null;
let session = null;

(async () => {
  session = await chrome.storage.session.get([
    'selectionImage', 'selectionTabId', 'selectionWindowId', 'selectionPageUrl', 'selectionPageTitle', 'selectionUiTabId'
  ]);
  if (!session.selectionImage || !session.selectionTabId) {
    status.textContent = 'No screenshot was found. Return to the extension and try again.';
    return;
  }
  originalImage = new Image();
  originalImage.onload = () => {
    canvas.width = originalImage.naturalWidth;
    canvas.height = originalImage.naturalHeight;
    context.drawImage(originalImage, 0, 0);
    const bounds = canvas.getBoundingClientRect();
    displayScaleX = originalImage.naturalWidth / bounds.width;
    displayScaleY = originalImage.naturalHeight / bounds.height;
  };
  originalImage.onerror = () => { status.textContent = 'The screenshot could not be loaded.'; };
  originalImage.src = session.selectionImage;
})();

function point(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(bounds.width, event.clientX - bounds.left)),
    y: Math.max(0, Math.min(bounds.height, event.clientY - bounds.top))
  };
}

function updateSelection() {
  if (!startPoint || !endPoint) return;
  const x = Math.min(startPoint.x, endPoint.x);
  const y = Math.min(startPoint.y, endPoint.y);
  selectionBox.style.left = `${x}px`;
  selectionBox.style.top = `${y}px`;
  selectionBox.style.width = `${Math.abs(endPoint.x - startPoint.x)}px`;
  selectionBox.style.height = `${Math.abs(endPoint.y - startPoint.y)}px`;
}

canvas.addEventListener('pointerdown', (event) => {
  if (!originalImage) return;
  startPoint = point(event);
  endPoint = startPoint;
  selectionBox.hidden = false;
  selectionBox.style.display = 'block';
  canvas.setPointerCapture(event.pointerId);
  updateSelection();
});
canvas.addEventListener('pointermove', (event) => {
  if (!startPoint) return;
  endPoint = point(event);
  updateSelection();
});
canvas.addEventListener('pointerup', (event) => {
  if (!startPoint) return;
  endPoint = point(event);
  updateSelection();
  canvas.releasePointerCapture(event.pointerId);
});
canvas.addEventListener('pointercancel', () => { startPoint = null; endPoint = null; selectionBox.style.display = 'none'; });

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readPageMetrics(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => ({
      width: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0),
      height: Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      oldX: window.scrollX,
      oldY: window.scrollY
    })
  });
  if (!result) throw new Error('Could not read the webpage dimensions.');
  return result;
}

async function scrollTo(tabId, left, top) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: ({ left, top }) => {
      window.scrollTo({ left, top, behavior: 'instant' });
      return { x: window.scrollX, y: window.scrollY };
    },
    args: [{ left, top }]
  });
  return result;
}

function canvasBlob(canvasElement) {
  return new Promise((resolve, reject) => canvasElement.toBlob((blob) => {
    if (blob) resolve(blob);
    else reject(new Error('Could not create the selected capture image.'));
  }, 'image/png'));
}

async function captureSelectedRegion() {
  if (!startPoint || !endPoint || !originalImage) throw new Error('Drag to select a region before saving.');
  const leftPx = Math.round(Math.min(startPoint.x, endPoint.x) * displayScaleX);
  const topPx = Math.round(Math.min(startPoint.y, endPoint.y) * displayScaleY);
  const widthPx = Math.round(Math.abs(endPoint.x - startPoint.x) * displayScaleX);
  const heightPx = Math.round(Math.abs(endPoint.y - startPoint.y) * displayScaleY);
  if (widthPx < 5 || heightPx < 5) throw new Error('The selected region is too small. Drag a larger rectangle.');

  const tabId = session.selectionTabId;
  const metrics = await readPageMetrics(tabId);
  const screenshotScaleX = originalImage.naturalWidth / metrics.viewportWidth;
  const screenshotScaleY = originalImage.naturalHeight / metrics.viewportHeight;
  // The source tab may already be scrolled when the user opens Custom capture.
  // Convert the viewport selection into document coordinates.
  const selectedX = metrics.oldX + leftPx / screenshotScaleX;
  const selectedY = metrics.oldY + topPx / screenshotScaleY;
  const selectedWidth = widthPx / screenshotScaleX;
  const documentHeight = Math.max(selectedY, metrics.height);
  const outputHeightCss = Math.max(1, documentHeight - selectedY);
  const output = document.createElement('canvas');
  output.width = Math.max(1, Math.round(selectedWidth * screenshotScaleX));
  output.height = Math.max(1, Math.round(outputHeightCss * screenshotScaleY));
  if (output.width * output.height > 100_000_000 || output.height > 30000) {
    throw new Error('This custom full-page region is too large to stitch safely. Select a narrower region or use Visible capture.');
  }
  const outputContext = output.getContext('2d', { alpha: false });
  if (!outputContext) throw new Error('Could not create the output image.');

  // The selection defines the horizontal crop. Its top edge defines where the
  // scrolling capture begins; the crop continues to the bottom of the document.
  const step = Math.max(1, metrics.viewportHeight - 100);
  try {
    for (let documentY = selectedY; documentY < documentHeight; documentY += step) {
      const actual = await scrollTo(tabId, selectedX, documentY);
      await delay(650);
      // captureVisibleTab captures the active tab, so briefly activate the source page,
      // take its screenshot, then return to this selector tab.
      await chrome.tabs.update(tabId, { active: true });
      await delay(120);
      const dataUrl = await chrome.tabs.captureVisibleTab(session.selectionWindowId, { format: 'png' });
      await chrome.tabs.update(session.selectionUiTabId, { active: true });
      await delay(80);
      const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
      const cropX = Math.max(0, Math.round((selectedX - actual.x) * screenshotScaleX));
      const cropY = Math.max(0, Math.round((documentY - actual.y) * screenshotScaleY));
      const destinationY = Math.round((documentY - selectedY) * screenshotScaleY);
      const cropWidth = Math.min(output.width, bitmap.width - cropX);
      const cropHeight = Math.min(bitmap.height - cropY, output.height - destinationY);
      if (cropWidth > 0 && cropHeight > 0) {
        outputContext.drawImage(bitmap, cropX, cropY, cropWidth, cropHeight, 0, destinationY, cropWidth, cropHeight);
      }
      bitmap.close();
    }
  } finally {
    await scrollTo(tabId, metrics.oldX, metrics.oldY).catch(() => {});
  }

  const blob = await canvasBlob(output);
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not prepare the custom capture for download.'));
    reader.readAsDataURL(blob);
  });
  const { saveFolder = 'Charlie-MJ-Capture-Studio', history = [], format = 'png' } = await chrome.storage.local.get({
    saveFolder: 'Charlie-MJ-Capture-Studio', history: [], format: 'png'
  });
  const safeTitle = (session.selectionPageTitle || 'capture').replace(/[\\/:*?"<>|]/g, '_').slice(0, 70);
  const filename = `${saveFolder}/${safeTitle}-custom-${new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')}.${format}`;
  const downloadId = await chrome.downloads.download({ url: dataUrl, filename, saveAs: false, conflictAction: 'uniquify' });
  history.unshift({
    id: downloadId, filename, url: session.selectionPageUrl || '', title: safeTitle,
    createdAt: new Date().toISOString(), mode: 'custom'
  });
  await chrome.storage.local.set({ history: history.slice(0, 100) });
  await chrome.storage.session.remove(['selectionImage', 'selectionTabId', 'selectionWindowId', 'selectionPageUrl', 'selectionPageTitle', 'selectionUiTabId']);
}

document.querySelector('#cancel').addEventListener('click', () => window.close());
document.querySelector('#save').addEventListener('click', async () => {
  const saveButton = document.querySelector('#save');
  saveButton.disabled = true;
  status.textContent = 'Capturing selected region while scrolling to the bottom…';
  try {
    await captureSelectedRegion();
    status.textContent = 'Custom full-page capture saved. You can close this tab.';
    saveButton.textContent = 'Saved';
  } catch (error) {
    status.textContent = error?.message || 'Custom capture failed.';
    saveButton.disabled = false;
  }
});
