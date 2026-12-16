/* Charlie MJ Capture Studio — Video and subtitle utilities.
 * The trim exporter uses HTMLMediaElement.captureStream() and MediaRecorder.
 * It intentionally exports WebM only; MP4 requires an encoder not bundled here.
 */
(() => {
  'use strict';
  const byId = (id) => document.getElementById(id);
  const video = byId('videoPreview');
  if (!video) return;
  let sourceUrl = null;

  /** Create a browser download from a generated Blob. */
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /** Convert seconds to an SRT timestamp (HH:MM:SS,mmm). */
  function toSrtTime(seconds) {
    const ms = Math.max(0, Math.round(Number(seconds) * 1000));
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  }

  /** Convert seconds to a WebVTT timestamp (HH:MM:SS.mmm). */
  function toVttTime(seconds) { return toSrtTime(seconds).replace(',', '.'); }

  byId('videoFile')?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceUrl = URL.createObjectURL(file);
    video.src = sourceUrl;
    video.load();
    byId('videoStatus').textContent = `Loaded ${file.name}.`;
  });

  video.addEventListener('loadedmetadata', () => {
    byId('trimStart').max = String(video.duration);
    byId('trimEnd').max = String(video.duration);
    byId('trimEnd').value = String(Number.isFinite(video.duration) ? video.duration.toFixed(2) : 0);
  });

  byId('exportTrim')?.addEventListener('click', async () => {
    const status = byId('videoStatus');
    const start = Number(byId('trimStart').value);
    const end = Number(byId('trimEnd').value);
    if (!video.src || !Number.isFinite(video.duration)) { status.textContent = 'Load a valid video first.'; return; }
    if (!(start >= 0 && end > start && end <= video.duration)) { status.textContent = 'Choose a valid range within the video duration.'; return; }
    if (typeof video.captureStream !== 'function' || typeof MediaRecorder === 'undefined') { status.textContent = 'This Chrome build does not support video capture export.'; return; }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mime) { status.textContent = 'No supported WebM encoder was found.'; return; }
    const chunks = [];
    let recorder;
    let stream;
    try {
      status.textContent = 'Exporting in real time. Keep this Studio tab open until it finishes…';
      video.pause();
      video.currentTime = start;
      await new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error('Video seek timed out.')), 10000);
        video.addEventListener('seeked', () => { clearTimeout(timeout); resolve(); }, { once: true });
      });
      stream = video.captureStream();
      recorder = new MediaRecorder(stream, { mimeType });
      recorder.addEventListener('dataavailable', (event) => { if (event.data.size) chunks.push(event.data); });
      const stopped = new Promise((resolve, reject) => {
        recorder.addEventListener('stop', resolve, { once: true });
        recorder.addEventListener('error', () => reject(new Error('MediaRecorder failed during export.')), { once: true });
      });
      recorder.start(500);
      await video.play();
      await new Promise((resolve) => {
        const check = () => video.currentTime >= end || video.ended ? resolve() : requestAnimationFrame(check);
        check();
      });
      video.pause();
      if (recorder.state !== 'inactive') recorder.stop();
      await stopped;
      const blob = new Blob(chunks, { type: mime });
      if (!blob.size) throw new Error('The selected range produced an empty file.');
      downloadBlob(blob, `Charlie-MJ-Trim-${new Date().toISOString().replaceAll(':', '-')}.webm`);
      status.textContent = `Export complete (${(blob.size / 1048576).toFixed(1)} MB).`;
    } catch (error) {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      status.textContent = `Export failed: ${error.message}`;
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      video.pause();
    }
  });

  byId('subtitleFile')?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    byId('subtitleText').value = await file.text();
    byId('subtitleStatus').textContent = `Loaded ${file.name}. Edit the text, then export as SRT or VTT.`;
  });

  byId('exportSrt')?.addEventListener('click', () => {
    const content = byId('subtitleText').value.trim();
    if (!content) { byId('subtitleStatus').textContent = 'Enter or import subtitle content first.'; return; }
    downloadBlob(new Blob([content.replace(/^WEBVTT\s*/i, '').trim() + '\n'], { type: 'application/x-subrip' }), 'Charlie-MJ-Subtitles.srt');
  });

  byId('exportVtt')?.addEventListener('click', () => {
    const content = byId('subtitleText').value.trim();
    if (!content) { byId('subtitleStatus').textContent = 'Enter or import subtitle content first.'; return; }
    const normalized = content.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2').replace(/^WEBVTT\s*/i, '').trim();
    downloadBlob(new Blob([`WEBVTT\n\n${normalized}\n`], { type: 'text/vtt' }), 'Charlie-MJ-Subtitles.vtt');
  });

  window.addEventListener('beforeunload', () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); });
})();
