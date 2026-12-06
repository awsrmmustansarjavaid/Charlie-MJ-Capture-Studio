// Offscreen document: stitches screenshot tiles into one or more image parts.
// Large output is split into parts so no single canvas exceeds browser limits.
const jobs = new Map();
const MAX_DIM = 16000;

function mime(format) { return format === 'jpg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'; }

async function decode(dataUrl) {
  const res = await fetch(dataUrl);
  return createImageBitmap(await res.blob());
}

async function finishPart(job, index) {
  const part = job.parts.get(index);
  if (!part || part.done) return null;
  part.done = true;
  const blob = await part.canvas.convertToBlob({ type: mime(job.format), quality: job.quality / 100 });
  const url = URL.createObjectURL(blob);
  job.urls.push(url);
  part.canvas.width = part.canvas.height = 1;   // release memory
  job.parts.delete(index);
  return { index, count: job.count, url, width: job.outW, height: part.h, bytes: blob.size };
}

const handlers = {
  begin({ jobId, outW, outH, format, quality }) {
    if (outW > MAX_DIM) throw new Error(`The page is ${outW}px wide when captured, which is more than the ${MAX_DIM}px limit. Use Custom to select a narrower area.`);
    const partMax = Math.max(2000, Math.min(MAX_DIM, Math.floor(40_000_000 / outW)));
    const count = Math.max(1, Math.ceil(outH / partMax));
    const partH = Math.ceil(outH / count);
    jobs.set(jobId, { outW, outH, format, quality, count, partH, parts: new Map(), urls: [], finished: new Set() });
    return { count };
  },

  async tile({ jobId, dataUrl, sx, sy, sw, sh, dx, dy, finalizeAbove }) {
    const job = jobs.get(jobId);
    if (!job) throw new Error('Unknown capture job.');
    const bmp = await decode(dataUrl);
    try {
      sw = Math.min(sw, bmp.width - sx); sh = Math.min(sh, bmp.height - sy);
      if (sw <= 0 || sh <= 0) return { parts: [] };
      const first = Math.floor(dy / job.partH), last = Math.floor((dy + sh - 1) / job.partH);
      for (let i = first; i <= last && i < job.count; i++) {
        if (job.finished.has(i)) continue;
        const top = i * job.partH, h = Math.min(job.partH, job.outH - top);
        let part = job.parts.get(i);
        if (!part) {
          const canvas = new OffscreenCanvas(job.outW, h);
          const ctx = canvas.getContext('2d', { alpha: false });
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, job.outW, h);
          part = { canvas, ctx, h };
          job.parts.set(i, part);
        }
        const y0 = Math.max(dy, top), y1 = Math.min(dy + sh, top + h);
        if (y1 <= y0) continue;
        part.ctx.drawImage(bmp, sx, sy + (y0 - dy), sw, y1 - y0, dx, y0 - top, sw, y1 - y0);
      }
    } finally { bmp.close(); }
    const done = [];
    if (finalizeAbove != null) {
      for (const i of [...job.parts.keys()]) {
        if ((i + 1) * job.partH <= finalizeAbove) { job.finished.add(i); done.push(await finishPart(job, i)); }
      }
    }
    return { parts: done.filter(Boolean) };
  },

  async end({ jobId }) {
    const job = jobs.get(jobId);
    const done = [];
    for (const i of [...job.parts.keys()]) { job.finished.add(i); done.push(await finishPart(job, i)); }
    return { parts: done.filter(Boolean) };
  },

  release({ jobId }) {
    const job = jobs.get(jobId);
    if (job) { job.urls.forEach((u) => URL.revokeObjectURL(u)); jobs.delete(jobId); }
    return {};
  }
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== 'offscreen') return false;
  Promise.resolve().then(() => handlers[msg.action](msg))
    .then((r) => sendResponse({ ok: true, ...r }))
    .catch((e) => sendResponse({ ok: false, error: e?.message || String(e) }));
  return true;
});
