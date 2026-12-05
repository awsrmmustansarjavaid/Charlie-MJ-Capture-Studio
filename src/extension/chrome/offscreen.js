let mediaStream;
let mediaRecorder;
let recordedChunks = [];

/** Starts a MediaRecorder session for a stream granted by Chrome tabCapture. */
async function startRecording(streamId) {
  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      mandatory: {
        chromeMediaSource: "tab",
        chromeMediaSourceId: streamId
      }
    }
  });
  recordedChunks = [];
  // Prefer VP9 when available, then fall back to the broadly supported WebM codec.
  const preferredMimeType = "video/webm;codecs=vp9";
  const fallbackMimeType = "video/webm;codecs=vp8";
  const mimeType = MediaRecorder.isTypeSupported(preferredMimeType)
    ? preferredMimeType
    : fallbackMimeType;
  mediaRecorder = new MediaRecorder(mediaStream, { mimeType });
  mediaRecorder.addEventListener("dataavailable", (event) => {
    if (event.data.size > 0) recordedChunks.push(event.data);
  });
  mediaRecorder.start(1000);
}

/** Stops the active recording and downloads a local WebM file. */
async function stopRecording() {
  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    throw new Error("There is no active tab recording.");
  }

  await new Promise((resolve) => {
    mediaRecorder.addEventListener("stop", resolve, { once: true });
    mediaRecorder.stop();
  });
  mediaStream?.getTracks().forEach((track) => track.stop());

  const blob = new Blob(recordedChunks, { type: "video/webm" });
  const reader = new FileReader();
  const dataUrl = await new Promise((resolve, reject) => {
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const filename = `Charlie-MJ-Captures/Recording-${new Date().toISOString().replaceAll(":", "-")}.webm`;
  await chrome.downloads.download({ url: dataUrl, filename, saveAs: true });
  mediaRecorder = undefined;
  mediaStream = undefined;
  recordedChunks = [];
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "OFFSCREEN_START_RECORDING") {
    startRecording(message.streamId).then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }
  if (message.type === "OFFSCREEN_STOP_RECORDING") {
    stopRecording().then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }
  return false;
});
