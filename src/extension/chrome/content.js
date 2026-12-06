// Page-side helper injected on demand. Exposes window.__cmj for the background
// capture engine and hosts the Custom selection overlay.
(() => {
  if (window.__cmj && window.__cmj.v === 3) return;
  const root = document.documentElement;
  const S = { el: null, hidden: [], styleEl: null, origX: 0, origY: 0, sel: null };

  const docSize = () => ({
    w: Math.max(root.scrollWidth, document.body ? document.body.scrollWidth : 0, root.clientWidth),
    h: Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0, root.clientHeight)
  });

  // When the window itself does not scroll (app-style pages), find the large inner scroller.
  function findScroller() {
    if (docSize().h - root.clientHeight > 40) return null;
    const vw = innerWidth, vh = innerHeight;
    let best = null, bestScore = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (el.scrollHeight - el.clientHeight < 40) continue;
      if (!/(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY)) continue;
      const r = el.getBoundingClientRect();
      const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (area < vw * vh * 0.25) continue;
      const score = area + el.scrollHeight;
      if (score > bestScore) { best = el; bestScore = score; }
    }
    return best;
  }

  function metrics() {
    const base = { iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio };
    if (S.el) {
      const r = S.el.getBoundingClientRect();
      return { ...base, kind: 'element', docW: S.el.clientWidth, docH: S.el.scrollHeight, cw: S.el.clientWidth, ch: S.el.clientHeight,
        ox: r.left + S.el.clientLeft, oy: r.top + S.el.clientTop, sx: S.el.scrollLeft, sy: S.el.scrollTop };
    }
    const d = docSize();
    return { ...base, kind: 'window', docW: d.w, docH: d.h, cw: root.clientWidth, ch: root.clientHeight, ox: 0, oy: 0, sx: scrollX, sy: scrollY };
  }

  function scrollToPos(x, y) {
    if (S.el) S.el.scrollTo({ left: x, top: y, behavior: 'instant' });
    else window.scrollTo({ left: x, top: y, behavior: 'instant' });
    return metrics();
  }

  function init({ entire }) {
    cleanup(true);
    S.origX = scrollX; S.origY = scrollY;
    S.styleEl = document.createElement('style');
    S.styleEl.textContent = 'html,body,*{scroll-behavior:auto !important}';
    (document.head || root).appendChild(S.styleEl);
    S.el = entire ? findScroller() : null;
    if (S.el) { S.origEl = { x: S.el.scrollLeft, y: S.el.scrollTop }; }
    const m = metrics();
    // Only trust horizontal overflow when the page can really scroll sideways.
    if (m.docW > m.cw + 2) {
      const before = m.sx;
      const probe = scrollToPos(m.docW, m.sy);
      if (probe.sx <= before + 1) m.docW = m.cw;
      scrollToPos(before, m.sy);
    }
    return m;
  }

  function restoreHidden() {
    for (const h of S.hidden) {
      if (h.v) h.el.style.setProperty('visibility', h.v, h.p); else h.el.style.removeProperty('visibility');
    }
    S.hidden = [];
  }

  // mode: none | all | bottom (hide bottom-anchored only) | top (hide top-anchored only)
  function hideFixed(mode) {
    restoreHidden();
    if (mode === 'none') return 0;
    const ih = innerHeight;
    for (const el of document.querySelectorAll('body *')) {
      if (S.el && (el.contains(S.el))) continue;
      const pos = getComputedStyle(el).position;
      if (pos !== 'fixed' && pos !== 'sticky') continue;
      if (el.id === '__cmj_sel') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const isBottom = r.top + r.height / 2 > ih / 2;
      if (mode === 'bottom' && !isBottom) continue;
      if (mode === 'top' && isBottom) continue;
      S.hidden.push({ el, v: el.style.getPropertyValue('visibility'), p: el.style.getPropertyPriority('visibility') });
      el.style.setProperty('visibility', 'hidden', 'important');
    }
    return S.hidden.length;
  }

  function cleanup(skipScroll) {
    restoreHidden();
    if (S.styleEl) { S.styleEl.remove(); S.styleEl = null; }
    if (!skipScroll) {
      if (S.el && S.origEl) S.el.scrollTo({ left: S.origEl.x, top: S.origEl.y, behavior: 'instant' });
      window.scrollTo({ left: S.origX, top: S.origY, behavior: 'instant' });
    }
    S.el = null; S.origEl = null;
  }

  // ---------------------------------------------------------------- selector
  function stopSelector() {
    if (S.sel) { S.sel.destroy(); S.sel = null; }
  }

  function startSelector({ toBottomDefault }) {
    stopSelector();
    const host = document.createElement('div');
    host.id = '__cmj_sel';
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;cursor:crosshair;touch-action:none;';
    const sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = `
<style>
*{box-sizing:border-box;font-family:Segoe UI,Arial,sans-serif}
.dim{position:absolute;inset:0;background:rgba(8,14,26,.45)}
.rect{position:absolute;display:none;border:2px solid #20c5ff;box-shadow:0 0 0 100vmax rgba(8,14,26,.5);cursor:move}
.rect .h{position:absolute;width:12px;height:12px;background:#fff;border:2px solid #1679ef;border-radius:50%}
.h[data-h=nw]{left:-7px;top:-7px;cursor:nwse-resize}.h[data-h=n]{left:calc(50% - 6px);top:-7px;cursor:ns-resize}
.h[data-h=ne]{right:-7px;top:-7px;cursor:nesw-resize}.h[data-h=e]{right:-7px;top:calc(50% - 6px);cursor:ew-resize}
.h[data-h=se]{right:-7px;bottom:-7px;cursor:nwse-resize}.h[data-h=s]{left:calc(50% - 6px);bottom:-7px;cursor:ns-resize}
.h[data-h=sw]{left:-7px;bottom:-7px;cursor:nesw-resize}.h[data-h=w]{left:-7px;top:calc(50% - 6px);cursor:ew-resize}
.label{position:absolute;left:0;top:-30px;background:#101827;color:#fff;font-size:12px;padding:4px 8px;border-radius:6px;white-space:nowrap}
.rect.low .label{top:auto;bottom:-30px}
.bar{position:absolute;top:12px;left:50%;transform:translateX(-50%);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;
 background:#101827;color:#fff;padding:10px 12px;border-radius:12px;box-shadow:0 6px 24px #0008;cursor:default;max-width:calc(100vw - 24px)}
.bar span{font-size:12px;color:#b7c7dc;max-width:260px;line-height:1.35}
button{border:0;border-radius:8px;padding:9px 13px;font-weight:600;font-size:13px;color:#fff;background:#1679ef;cursor:pointer}
button.alt{background:#0d9a6a}button.sec{background:#40516b}button:disabled{opacity:.45;cursor:not-allowed}
label{font-size:12px;color:#dce8f8;display:flex;gap:5px;align-items:center;cursor:pointer}
</style>
<div class="dim"></div>
<div class="rect"><div class="label"></div>
${['nw','n','ne','e','se','s','sw','w'].map((h) => `<i class="h" data-h="${h}"></i>`).join('')}</div>
<div class="bar"><span>Drag to select. Scroll the page while dragging to extend downward. Enter = capture, Esc = cancel.</span>
<label><input type="checkbox" id="bottom"> Scroll to page bottom</label>
<button id="go" disabled>Capture selection</button><button class="sec" id="cancel">Cancel</button></div>`;
    document.documentElement.appendChild(host);

    const $ = (q) => sh.querySelector(q);
    const rectEl = $('.rect'), label = $('.label'), goBtn = $('#go'), bottomBox = $('#bottom');
    bottomBox.checked = !!toBottomDefault;
    let rect = null;       // document coordinates
    let drag = null;
    const last = { cx: 0, cy: 0 };
    let timer = 0;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const docPoint = () => {
      const d = docSize();
      return { x: clamp(last.cx + scrollX, 0, d.w), y: clamp(last.cy + scrollY, 0, d.h) };
    };

    function render() {
      if (!rect) { rectEl.style.display = 'none'; goBtn.disabled = true; return; }
      rectEl.style.display = 'block';
      rectEl.style.left = `${rect.x - scrollX}px`;
      rectEl.style.top = `${rect.y - scrollY}px`;
      rectEl.style.width = `${rect.w}px`;
      rectEl.style.height = `${rect.h}px`;
      rectEl.classList.toggle('low', rect.y - scrollY < 36);
      const dpr = devicePixelRatio;
      label.textContent = `${Math.round(rect.w * dpr)} × ${Math.round(rect.h * dpr)} px` + (bottomBox.checked ? ' · to page bottom' : '');
      goBtn.disabled = rect.w < 5 || rect.h < 5;
    }

    function applyDrag() {
      if (!drag) return;
      const p = docPoint();
      const d = docSize();
      if (drag.type === 'new') {
        rect = { x: Math.min(drag.ax, p.x), y: Math.min(drag.ay, p.y), w: Math.abs(p.x - drag.ax), h: Math.abs(p.y - drag.ay) };
      } else if (drag.type === 'move') {
        rect = { ...rect, x: clamp(p.x - drag.ox, 0, d.w - rect.w), y: clamp(p.y - drag.oy, 0, d.h - rect.h) };
      } else {
        let { x, y, w, h } = drag.start;
        let r = x + w, b = y + h;
        if (drag.h.includes('w')) x = Math.min(p.x, r - 1);
        if (drag.h.includes('e')) r = Math.max(p.x, x + 1);
        if (drag.h.includes('n')) y = Math.min(p.y, b - 1);
        if (drag.h.includes('s')) b = Math.max(p.y, y + 1);
        rect = { x, y, w: r - x, h: b - y };
      }
      render();
    }

    function tick() {
      if (!drag) return;
      const edge = 48;
      let dy = 0;
      if (last.cy > innerHeight - edge) dy = Math.min(40, (last.cy - (innerHeight - edge)) / 2 + 4);
      else if (last.cy < edge) dy = -Math.min(40, (edge - last.cy) / 2 + 4);
      let dx = 0;
      if (last.cx > innerWidth - edge) dx = 14; else if (last.cx < edge) dx = -14;
      if (dx || dy) { scrollBy({ left: dx, top: dy, behavior: 'instant' }); applyDrag(); }
    }

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const t = e.composedPath()[0];
      if (t.closest && t.closest('.bar')) return;
      last.cx = e.clientX; last.cy = e.clientY;
      const p = docPoint();
      const handle = t.dataset && t.dataset.h;
      if (handle && rect) drag = { type: 'resize', h: handle, start: { ...rect } };
      else if (rect && t.closest && t.closest('.rect')) drag = { type: 'move', ox: p.x - rect.x, oy: p.y - rect.y };
      else drag = { type: 'new', ax: p.x, ay: p.y };
      host.setPointerCapture(e.pointerId);
      clearInterval(timer);
      timer = setInterval(tick, 16);
      e.preventDefault();
    });
    host.addEventListener('pointermove', (e) => { last.cx = e.clientX; last.cy = e.clientY; applyDrag(); });
    const endDrag = (e) => {
      if (!drag) return;
      last.cx = e.clientX; last.cy = e.clientY; applyDrag();
      drag = null; clearInterval(timer);
      if (rect && (rect.w < 5 || rect.h < 5)) { rect = null; render(); }
    };
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);
    const onScroll = () => { applyDrag(); render(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    function submit() {
      if (!rect || rect.w < 5 || rect.h < 5) return;
      const out = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
      const toBottom = bottomBox.checked;
      stopSelector();
      chrome.runtime.sendMessage({ type: 'custom-capture', rect: out, toBottom });
    }
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stopSelector(); return; }
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(); return; }
      if (rect && e.key.startsWith('Arrow')) {
        e.preventDefault(); e.stopPropagation();
        const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        if (e.shiftKey) { rect = { ...rect, w: Math.max(5, rect.w + dx), h: Math.max(5, rect.h + dy) }; }
        else rect = { ...rect, x: Math.max(0, rect.x + dx), y: Math.max(0, rect.y + dy) };
        render();
      }
    };
    window.addEventListener('keydown', onKey, true);
    bottomBox.addEventListener('change', render);
    goBtn.addEventListener('click', submit);
    $('#cancel').addEventListener('click', stopSelector);

    S.sel = {
      destroy() {
        clearInterval(timer);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        window.removeEventListener('keydown', onKey, true);
        host.remove();
      }
    };
    render();
  }

  window.__cmj = { v: 3, init, metrics, scrollTo: scrollToPos, hideFixed, cleanup, startSelector, stopSelector };
})();
