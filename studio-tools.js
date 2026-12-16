/**
 * @file studio-tools.js
 * @description Extra annotation, caption, adjustment and export tools for the image editor.
 * Loaded after studio.js and reuses its canvas, history and download helpers.
 */
(() => {
  'use strict';

  const panel = document.querySelector('#view-editor .tools');
  const toolSelect = document.querySelector('#drawTool');
  let origin = null; // Pointer-down position in canvas pixels.
  let marker = 1;    // Next number for the step-marker tool.

  /** Current annotation color and stroke width. */
  const style = () => ({
    color: document.querySelector('#drawColor').value,
    width: Number(document.querySelector('#drawWidth').value),
  });

  /* ---------- Annotation tools ---------- */

  [['line', 'Line'], ['ellipse', 'Ellipse / circle'], ['highlight', 'Highlighter'],
    ['redact', 'Redact (solid black)'], ['number', 'Numbered step']]
    .forEach(([value, label]) => toolSelect.add(new Option(label, value)));

  /** Draw functions keyed by tool; each receives the drag start and end points. */
  const painters = {
    line(a, b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    },
    ellipse(a, b) {
      ctx.beginPath();
      ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2,
        Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    },
    highlight(a, b) {
      ctx.globalAlpha = 0.35;
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    },
    redact(a, b) {
      ctx.fillStyle = '#000';
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    },
    number(a) {
      const radius = Math.max(14, style().width * 4);
      ctx.beginPath();
      ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${radius}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(marker++), a.x, a.y);
    },
  };

  canvas.addEventListener('pointerdown', (event) => {
    origin = baseImage ? point(event) : null;
  });

  canvas.addEventListener('pointerup', (event) => {
    const paint = painters[toolSelect.value];
    if (!origin || !paint) return;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = style().color;
    ctx.lineWidth = style().width;
    paint(origin, point(event));
    ctx.restore();
    origin = null;
    commitHistory();
  });

  /* ---------- Panel controls ---------- */

  panel.insertAdjacentHTML('beforeend', `
    <h3>Captions</h3>
    <label>Title<input id="capTitle" type="text"></label>
    <label>Subtitle<input id="capSubtitle" type="text"></label>
    <label>Watermark<input id="capMark" type="text"></label>
    <button class="button" id="applyCaption">Apply captions</button>
    <h3>Adjust</h3>
    <label>Brightness<input id="adjBright" type="range" min="50" max="150" value="100"></label>
    <label>Contrast<input id="adjContrast" type="range" min="50" max="150" value="100"></label>
    <label>Saturation<input id="adjSaturate" type="range" min="0" max="200" value="100"></label>
    <button class="button" id="applyAdjust">Apply adjustments</button>
    <button class="button" id="flipH">Flip horizontal</button>
    <button class="button" id="flipV">Flip vertical</button>
    <button class="button" id="exportWebp">Export WebP</button>
    <button class="button" id="copyImage">Copy to clipboard</button>`);

  const $id = (id) => document.getElementById(id);

  /**
   * Rebuild the canvas at a new size and record one undo step.
   * @param {number} width New canvas width.
   * @param {number} height New canvas height.
   * @param {(x: CanvasRenderingContext2D, source: HTMLCanvasElement) => void} render
   */
  function transform(width, height, render) {
    const source = document.createElement('canvas');
    source.width = canvas.width;
    source.height = canvas.height;
    source.getContext('2d').drawImage(canvas, 0, 0);
    canvas.width = width;
    canvas.height = height;
    ctx.save();
    render(ctx, source);
    ctx.restore();
    commitHistory();
  }

  /** Attach a click handler that only runs when an image is open. */
  const onEdit = (id, handler) => {
    $id(id).addEventListener('click', () => { if (baseImage) handler(); });
  };

  /* ---------- Captions ---------- */

  onEdit('applyCaption', () => {
    const title = $id('capTitle').value.trim();
    const subtitle = $id('capSubtitle').value.trim();
    const mark = $id('capMark').value.trim();
    if (!title && !subtitle && !mark) return;

    const size = Math.max(16, Math.round(canvas.width / 40));
    const top = title ? size * 2 : 0;       // Title bar above the image.
    const bottom = subtitle ? size * 2 : 0; // Subtitle bar below it.

    transform(canvas.width, canvas.height + top + bottom, (x, source) => {
      x.fillStyle = '#10223d';
      x.fillRect(0, 0, canvas.width, canvas.height);
      x.drawImage(source, 0, top);
      x.fillStyle = '#fff';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `bold ${size}px Arial`;
      if (title) x.fillText(title, canvas.width / 2, top / 2, canvas.width - size);
      x.font = `${Math.round(size * 0.75)}px Arial`;
      if (subtitle) x.fillText(subtitle, canvas.width / 2, canvas.height - bottom / 2, canvas.width - size);
      if (mark) {
        x.globalAlpha = 0.6;
        x.textAlign = 'right';
        x.shadowColor = '#000';
        x.shadowBlur = 4;
        x.fillText(mark, canvas.width - size / 2, canvas.height - bottom - size);
      }
    });
  });

  /* ---------- Adjustments ---------- */

  onEdit('applyAdjust', () => {
    transform(canvas.width, canvas.height, (x, source) => {
      x.filter = `brightness(${$id('adjBright').value}%) `
        + `contrast(${$id('adjContrast').value}%) `
        + `saturate(${$id('adjSaturate').value}%)`;
      x.drawImage(source, 0, 0);
    });
    ['adjBright', 'adjContrast', 'adjSaturate'].forEach((id) => { $id(id).value = 100; });
  });

  /** Mirror the image along the horizontal or vertical axis. */
  const flip = (sx, sy) => transform(canvas.width, canvas.height, (x, source) => {
    x.translate(sx < 0 ? canvas.width : 0, sy < 0 ? canvas.height : 0);
    x.scale(sx, sy);
    x.drawImage(source, 0, 0);
  });
  onEdit('flipH', () => flip(-1, 1));
  onEdit('flipV', () => flip(1, -1));

  /* ---------- Export and shortcuts ---------- */

  onEdit('exportWebp', () => {
    canvas.toBlob((blob) => downloadBlob(blob, `Charlie-MJ-Edited-${stamp()}.webp`), 'image/webp', 0.92);
  });

  onEdit('copyImage', () => {
    canvas.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        $id('copyImage').textContent = 'Copied';
      } catch {
        $id('copyImage').textContent = 'Copy failed';
      }
      setTimeout(() => { $id('copyImage').textContent = 'Copy to clipboard'; }, 1500);
    }, 'image/png');
  });

  // Restart step numbering whenever a new file is opened or the image is reset.
  $id('imageFile').addEventListener('change', () => { marker = 1; });
  $id('resetEdit').addEventListener('click', () => { marker = 1; });

  // Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z or Ctrl+Y redoes (editor view only).
  document.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.target.matches('input[type="text"], textarea')) return;
    if (!$id('view-editor').classList.contains('active')) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    applyHistory(editHistoryIndex + (key === 'y' || event.shiftKey ? 1 : -1));
  });
})();
