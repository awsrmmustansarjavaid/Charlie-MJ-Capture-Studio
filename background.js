let offscreenReady = false;
let recordingActive = false;

/** Ensure a single offscreen document owns media and canvas processing. */
async function ensureOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [chrome.runtime.getURL("offscreen.html")]
  });
  if (contexts.length) { offscreenReady = true; return; }
  if (!offscreenReady) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html", reasons: ["USER_MEDIA", "BLOBS"],
      justification: "Process user-requested screenshots and record a user-selected browser or desktop source."
    });
    offscreenReady = true;
  }
}

/**
 * Show a page-level drag selector and return CSS-pixel viewport coordinates.
 * Pointer events work with mouse, pen and touch, and the original page scroll
 * style is restored on both completion and cancellation.
 */
async function selectPageArea(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => new Promise((resolve) => {
      const existing = document.getElementById("cmj-area-selector");
      if (existing) existing.remove();

      const root = document.documentElement;
      const previousOverflow = root.style.overflow;
      const overlay = document.createElement("div");
      overlay.id = "cmj-area-selector";
      Object.assign(overlay.style, {
        position: "fixed", inset: "0", width: "100vw", height: "100vh",
        zIndex: "2147483647", cursor: "crosshair", touchAction: "none",
        pointerEvents: "auto", userSelect: "none", boxSizing: "border-box",
        background: "rgba(8, 18, 35, .28)"
      });
      root.style.overflow = "hidden";

      const hint = document.createElement("div");
      hint.textContent = "Drag to select capture area · Esc to cancel";
      Object.assign(hint.style, {
        position: "absolute", top: "18px", left: "50%", transform: "translateX(-50%)",
        zIndex: "1", pointerEvents: "none", whiteSpace: "nowrap",
        background: "#10223d", color: "white", padding: "10px 14px",
        borderRadius: "8px", font: "13px Segoe UI, sans-serif", boxShadow: "0 4px 18px #0008"
      });
      const selection = document.createElement("div");
      Object.assign(selection.style, {
        position: "absolute", border: "2px solid #22b9ff",
        background: "rgba(34,185,255,.18)", display: "none",
        boxSizing: "border-box", pointerEvents: "none"
      });
      overlay.append(hint, selection);
      root.appendChild(overlay);

      let startX = 0, startY = 0, pointerId = null;
      const cleanup = (value) => {
        window.removeEventListener("keydown", onKey, true);
        root.style.overflow = previousOverflow;
        overlay.remove();
        resolve(value);
      };
      const onKey = (event) => {
        if (event.key === "Escape") {
          event.preventDefault(); event.stopPropagation(); cleanup(null);
        }
      };
      window.addEventListener("keydown", onKey, true);

      overlay.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || event.target === hint) return;
        event.preventDefault(); event.stopPropagation();
        pointerId = event.pointerId;
        startX = event.clientX; startY = event.clientY;
        selection.style.display = "block";
        overlay.setPointerCapture(pointerId);
        selection.style.left = `${startX}px`;
        selection.style.top = `${startY}px`;
        selection.style.width = "1px";
        selection.style.height = "1px";
      });
      overlay.addEventListener("pointermove", (event) => {
        if (pointerId === null || event.pointerId !== pointerId) return;
        event.preventDefault();
        const left = Math.min(startX, event.clientX);
        const top = Math.min(startY, event.clientY);
        Object.assign(selection.style, {
          left: `${left}px`, top: `${top}px`,
          width: `${Math.abs(event.clientX - startX)}px`,
          height: `${Math.abs(event.clientY - startY)}px`
        });
      });
      overlay.addEventListener("pointerup", (event) => {
        if (pointerId === null || event.pointerId !== pointerId) return;
        event.preventDefault();
        const left = Math.max(0, Math.min(startX, event.clientX));
        const top = Math.max(0, Math.min(startY, event.clientY));
        const right = Math.min(window.innerWidth, Math.max(startX, event.clientX));
        const bottom = Math.min(window.innerHeight, Math.max(startY, event.clientY));
        const width = right - left, height = bottom - top;
        pointerId = null;
        cleanup(width >= 4 && height >= 4 ? {
          x: left, y: top, width, height,
          viewportWidth: window.innerWidth, viewportHeight: window.innerHeight
        } : null);
      });
      overlay.addEventListener("pointercancel", () => { pointerId = null; cleanup(null); }, { once: true });
    })
  });
  return result;
}


/** Capture and stitch a complete page from the service worker, not the popup.
 * This keeps the operation alive when the toolbar popup closes. Very long or
 * virtualized pages may still need manual section capture. */
async function captureFullPage(tabId, windowId) {
  const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId }, func: () => ({
    width: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0, innerWidth),
    height: Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0, innerHeight),
    vw: innerWidth, vh: innerHeight, x: scrollX, y: scrollY
  }) });
  if (!page || page.width < 1 || page.height < 1) throw new Error('Could not read webpage dimensions.');
  const pixelBudget = 55_000_000;
  const scale = Math.min(1, Math.sqrt(pixelBudget / (page.width * page.height)), 24000 / page.width, 24000 / page.height);
  if (!Number.isFinite(scale) || scale < .08) throw new Error('This page is too large for one image. Use manual section captures.');
  const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(page.width * scale)), Math.max(1, Math.ceil(page.height * scale)));
  const ctx = canvas.getContext('2d', { alpha: false });
  const offsets = (total, view) => { const max = Math.max(0, total-view), a=[]; for(let n=0;n<max;n+=view)a.push(n); if(!a.length||a[a.length-1]!==max)a.push(max); return [...new Set(a)]; };
  try {
    for (const y of offsets(page.height,page.vh)) for (const x of offsets(page.width,page.vw)) {
      const [{result: pos}] = await chrome.scripting.executeScript({target:{tabId},args:[x,y],func:async(a,b)=>{
        window.scrollTo({left:a,top:b,behavior:'instant'});
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        await new Promise(r=>setTimeout(r,140));
        return {x:scrollX,y:scrollY};
      }});
      const shot = await chrome.tabs.captureVisibleTab(windowId,{format:'png'});
      const bmp = await createImageBitmap(await (await fetch(shot)).blob());
      const dx=Math.round((pos?.x??x)*scale), dy=Math.round((pos?.y??y)*scale);
      ctx.drawImage(bmp,0,0,bmp.width,bmp.height,dx,dy,Math.min(Math.ceil(page.vw*scale),canvas.width-dx),Math.min(Math.ceil(page.vh*scale),canvas.height-dy));
      bmp.close();
    }
  } finally {
    await chrome.scripting.executeScript({target:{tabId},args:[page.x,page.y],func:(x,y)=>window.scrollTo({left:x,top:y,behavior:'instant'})}).catch(()=>{});
  }
  const blob=await canvas.convertToBlob({type:'image/png'});
  const dataUrl=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
  await ensureOffscreenDocument();
  const prefs=await chrome.storage.local.get({filenamePrefix:'Charlie-MJ-Captures',captureCaption:'',imageFormat:'png',imageQuality:90});
  const ext=prefs.imageFormat==='jpeg'?'jpg':'png';
  const filename=`${prefs.filenamePrefix}/Full-Page-${new Date().toISOString().replaceAll(':','-')}.${ext}`;
  const result=await chrome.runtime.sendMessage({type:'OFFSCREEN_PROCESS_IMAGE',dataUrl,caption:prefs.captureCaption,filename,imageFormat:prefs.imageFormat,imageQuality:Number(prefs.imageQuality)});
  if(!result?.ok) throw new Error(result?.error||'Full-page image could not be saved.');
  return {ok:true};
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type?.startsWith("OFFSCREEN_")) return false;
  (async () => {
    if (message.type === "CAPTURE_FULL_PAGE") return captureFullPage(message.tabId, message.windowId);
    if (message.type === "CAPTURE_SELECTED_AREA") {
      // captureVisibleTab always captures the active tab in the requested
      // window. Resolve and activate the intended tab first so a Studio popup
      // or another focused window cannot make us crop the wrong page.
      const tab = await chrome.tabs.get(message.tabId);
      if (!tab?.id || tab.windowId !== message.windowId) {
        throw new Error("The webpage tab is no longer available. Reopen Studio and try again.");
      }
      if (!/^https?:/i.test(tab.url || "")) {
        throw new Error("Custom capture is available on normal HTTP/HTTPS webpages, not Chrome or protected pages.");
      }
      if (!tab.active) await chrome.tabs.update(tab.id, { active: true });

      // Take the clean source frame BEFORE showing the selector. This avoids
      // timing/focus races and guarantees the selection overlay is never
      // accidentally included in the saved screenshot.
      const image = await chrome.tabs.captureVisibleTab(message.windowId, { format: "png" });
      const area = await selectPageArea(tab.id);
      if (!area) throw new Error("Area selection cancelled or too small. Drag a rectangle, or press Escape to cancel.");

      await ensureOffscreenDocument();
      const preferences = await chrome.storage.local.get({ captureCaption: "", filenamePrefix: "Charlie-MJ-Captures", imageFormat: "png", imageQuality: 90 });
      const extension = preferences.imageFormat === "jpeg" ? "jpg" : "png";
      const response = await chrome.runtime.sendMessage({
        type: "OFFSCREEN_PROCESS_IMAGE", dataUrl: image, crop: area,
        caption: preferences.captureCaption,
        imageFormat: preferences.imageFormat, imageQuality: Number(preferences.imageQuality),
        filename: `${preferences.filenamePrefix}/Selected-Area-${new Date().toISOString().replaceAll(":", "-")}.${extension}`
      });
      if (!response?.ok) throw new Error(response?.error || "Could not save selected area.");
      return { ok: true };
    }
    if (message.type === "START_RECORDING") {
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId: message.streamId, source: message.source });
      if (result?.ok) { recordingActive = true; await chrome.storage.session.set({ recordingActive: true }); }
      return result;
    }
    if (message.type === "REQUEST_SELECTED_AREA_RECORDING") {
      const area = await selectPageArea(message.tabId);
      if (!area) throw new Error("Area selection cancelled or too small.");
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: message.tabId });
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId, source: "tab", crop: area });
      if (result?.ok) { recordingActive = true; await chrome.storage.session.set({ recordingActive: true }); }
      return result;
    }
    if (message.type === "REQUEST_DESKTOP_RECORDING") {
      const streamId = await new Promise((resolve, reject) => {
        chrome.desktopCapture.chooseDesktopMedia(["screen", "window"], (id) => {
          if (chrome.runtime.lastError || !id) reject(new Error(chrome.runtime.lastError?.message || "Screen selection cancelled."));
          else resolve(id);
        });
      });
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_START_RECORDING", streamId, source: "desktop" });
      if (result?.ok) { recordingActive = true; await chrome.storage.session.set({ recordingActive: true }); }
      return result;
    }
    if (message.type === "STOP_RECORDING") {
      await ensureOffscreenDocument();
      const result = await chrome.runtime.sendMessage({ type: "OFFSCREEN_STOP_RECORDING" });
      if (result?.ok) { recordingActive = false; await chrome.storage.session.set({ recordingActive: false }); }
      return result;
    }
    if (message.type === "GET_RECORDING_STATE") { const state = await chrome.storage.session.get({ recordingActive: false }); return { ok: true, recording: Boolean(state.recordingActive || recordingActive) }; }
    if (message.type === "PROCESS_CAPTURE_IMAGE") {
      await ensureOffscreenDocument();
      return chrome.runtime.sendMessage({ type: "OFFSCREEN_PROCESS_IMAGE", ...message });
    }
    return { ok: false, error: "Unknown extension command." };
  })().then(sendResponse).catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
