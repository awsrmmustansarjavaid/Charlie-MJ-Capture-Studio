let micStream;
let audioContext;
let mediaStream;
let mediaRecorder;
let recordingStream;
let cropAnimationFrame = 0;
let cropVideo;
let recordedChunks = [];

/** Create a data URL from a Blob without exposing a temporary object URL. */
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Crop and caption a screenshot before saving it through Chrome Downloads. */
async function processCaptureImage({ dataUrl, crop, caption, filename, imageFormat = "png", imageQuality = 90 }) {
  const bitmap = await createImageBitmap(await (await fetch(dataUrl)).blob());
  // Chrome screenshots are rasterized at the effective browser scale, which
  // can differ from devicePixelRatio when browser zoom or Windows scaling is used.
  // Derive independent X/Y scale factors from the actual captured bitmap.
  const scaleX = crop?.viewportWidth ? bitmap.width / crop.viewportWidth : (crop?.devicePixelRatio || 1);
  const scaleY = crop?.viewportHeight ? bitmap.height / crop.viewportHeight : (crop?.devicePixelRatio || 1);
  const sx = crop ? Math.max(0, Math.round(crop.x * scaleX)) : 0;
  const sy = crop ? Math.max(0, Math.round(crop.y * scaleY)) : 0;
  const requestedWidth = crop ? Math.round(crop.width * scaleX) : bitmap.width;
  const requestedHeight = crop ? Math.round(crop.height * scaleY) : bitmap.height;
  const sw = crop ? Math.min(bitmap.width - sx, requestedWidth) : bitmap.width;
  const sh = crop ? Math.min(bitmap.height - sy, requestedHeight) : bitmap.height;
  if (sw <= 0 || sh <= 0 || sx >= bitmap.width || sy >= bitmap.height) {
    bitmap.close();
    throw new Error("The selected area is outside the captured viewport. Please select it again.");
  }
  const canvas = document.createElement("canvas");
  const captionHeight = caption?.trim() ? Math.max(48, Math.round(sw * 0.055)) : 0;
  canvas.width = sw; canvas.height = sh + captionHeight;
  const context = canvas.getContext("2d");
  context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
  bitmap.close();
  if (captionHeight) {
    context.fillStyle = "rgba(9, 20, 38, .94)";
    context.fillRect(0, sh, sw, captionHeight);
    context.fillStyle = "#ffffff";
    context.font = `600 ${Math.max(16, Math.round(captionHeight * .36))}px Segoe UI, Arial`;
    context.textBaseline = "middle";
    context.fillText(caption.trim().slice(0, 120), Math.round(captionHeight * .35), sh + captionHeight / 2, sw - captionHeight * .7);
  }
  const mimeType = `image/${imageFormat}`;
  const outputBlob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, Math.max(0.5, Math.min(1, imageQuality / 100))));
  if (!outputBlob) throw new Error("The screenshot could not be encoded.");
  const outputName = imageFormat === "jpeg" ? filename.replace(/\.png$/i, ".jpg") : filename;
  return { ok: true, url: URL.createObjectURL(outputBlob), filename: outputName };
}

/** Start recording a user-approved tab or desktop/window stream. */
async function startRecording(streamId, source, crop = null, settings = {}) {
  const isDesktop = source === "desktop";
  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: settings.tabAudio && !isDesktop ? { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } } : false,
    video: isDesktop ? {
      mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: streamId,
      maxFrameRate: 30, maxWidth: 3840, maxHeight: 2160 }
    } : {
      mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId }
    }
  });
  recordedChunks = [];
  const frameRate = Number(settings.frameRate) || 30;
  await mediaStream.getVideoTracks()[0]?.applyConstraints({ frameRate }).catch(() => {});
  recordingStream = mediaStream;
  if (crop && source === "tab") {
    cropVideo = document.createElement("video");
    cropVideo.muted = true;
    cropVideo.playsInline = true;
    cropVideo.srcObject = mediaStream;
    await cropVideo.play();
    const scale = cropVideo.videoWidth / crop.viewportWidth;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(2, Math.round(crop.width * scale));
    canvas.height = Math.max(2, Math.round(crop.height * scale));
    const context = canvas.getContext("2d");
    const drawFrame = () => {
      if (!cropVideo || cropVideo.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      context.drawImage(cropVideo, Math.round(crop.x * scale), Math.round(crop.y * scale), canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    };
    cropAnimationFrame = setInterval(drawFrame, 1000 / frameRate);
    recordingStream = canvas.captureStream(frameRate);
  }
  const sources = [];
  if (mediaStream.getAudioTracks().length) sources.push(mediaStream);
  if (settings.microphone) sources.push(micStream = await navigator.mediaDevices.getUserMedia({ audio: true }));
  if (sources.length) {
    audioContext = new AudioContext();
    const mix = audioContext.createMediaStreamDestination();
    for (const source of sources) {
      const node = audioContext.createMediaStreamSource(source);
      node.connect(mix);
      if (source === mediaStream) node.connect(audioContext.destination); // keep the tab audible
    }
    recordingStream = new MediaStream([...recordingStream.getVideoTracks(), ...mix.stream.getAudioTracks()]);
  }
  const preferred = "video/webm;codecs=vp9";
  const fallback = "video/webm;codecs=vp8";
  const mimeType = settings.recordingFormat === "mp4" && MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4"
    : MediaRecorder.isTypeSupported(preferred) ? preferred : fallback;
  const videoBitsPerSecond = settings.recordingQuality === "high" ? 8_000_000 : 3_500_000;
  mediaRecorder = new MediaRecorder(recordingStream, { mimeType, videoBitsPerSecond });
  mediaRecorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) recordedChunks.push(event.data);
  });
  mediaRecorder.start(1000);
}

/** Stop the active recording and save a WebM file locally. */
async function stopRecording() {
  if (!mediaRecorder || mediaRecorder.state === "inactive") throw new Error("There is no active recording.");
  await new Promise((resolve) => {
    mediaRecorder.addEventListener("stop", resolve, { once: true });
    mediaRecorder.stop();
  });
  if (cropAnimationFrame) clearInterval(cropAnimationFrame);
  recordingStream?.getTracks().forEach((track) => track.stop());
  if (recordingStream !== mediaStream) mediaStream?.getTracks().forEach((track) => track.stop());
  if (cropVideo) { cropVideo.pause(); cropVideo.srcObject = null; cropVideo.remove(); }
  const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType });
  const filename = `Charlie-MJ-Captures/Recording-${new Date().toISOString().replaceAll(":", "-")}.${blob.type.startsWith("video/mp4") ? "mp4" : "webm"}`;
  micStream?.getTracks().forEach((track) => track.stop());
  mediaStream?.getTracks().forEach((track) => track.stop());
  await audioContext?.close();
  micStream = audioContext = undefined;
  const url = URL.createObjectURL(blob);
  mediaRecorder = undefined; mediaStream = undefined; recordingStream = undefined; cropVideo = undefined; cropAnimationFrame = 0; recordedChunks = [];
  return { ok: true, url, filename };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  let operation;
  if (message.type === "OFFSCREEN_START_RECORDING") operation = startRecording(message.streamId, message.source, message.crop || null, message.settings);
  else if (message.type === "OFFSCREEN_STOP_RECORDING") operation = stopRecording();
  else if (message.type === "OFFSCREEN_PROCESS_IMAGE") operation = processCaptureImage(message);
  else return false;
  operation.then((result) => sendResponse(result || { ok: true }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
