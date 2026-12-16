/**
 * @file studio-recorder.js
 * @description Screen recording with webcam picture-in-picture and microphone mixing.
 */
(() => {
  'use strict';

  document.querySelector('#view-record .record-grid').insertAdjacentHTML('beforeend', `
    <article class="panel-card">
      <h3>Screen + webcam + microphone</h3>
      <label>Camera<select id="pipCamera"><option value="">No camera</option></select></label>
      <label>Microphone<select id="pipMic"><option value="">No microphone</option></select></label>
      <label>Webcam shape<select id="pipShape"><option value="circle">Circle</option><option value="rect">Rectangle</option></select></label>
      <label>Frame rate<select id="pipFps"><option>30</option><option>60</option><option>15</option></select></label>
      <div class="row">
        <button class="button subtle" id="pipDevices">Allow camera and mic</button>
        <button class="button primary" id="pipStart">Start</button>
        <button class="button" id="pipPause" disabled>Pause</button>
        <button class="button danger" id="pipStop" disabled>Stop &amp; save</button>
      </div>
      <div class="record-state" id="pipState" role="status">Ready</div>
      <canvas id="pipPreview" width="0" height="0" style="max-width:100%"></canvas>
      <p class="hint">Keep this Studio tab open while recording.</p>
    </article>`);

  const el = (id) => document.getElementById(id);
  const preview = el('pipPreview');
  let session = null; // Resources of the active recording.
  let busy = false;   // Guards against double starts.

  const status = (text) => { el('pipState').textContent = text; };

  /** Enable only the buttons that make sense for the current state. */
  const buttons = (recording) => {
    el('pipStart').disabled = recording;
    el('pipPause').disabled = el('pipStop').disabled = !recording;
  };

  /** Ask for permission, then list the available cameras and microphones. */
  el('pipDevices').onclick = async () => {
    try {
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      probe.getTracks().forEach((track) => track.stop());
      const devices = await navigator.mediaDevices.enumerateDevices();
      [['videoinput', 'pipCamera', 'Camera'], ['audioinput', 'pipMic', 'Microphone']]
        .forEach(([kind, id, name]) => {
          el(id).length = 1;
          devices.filter((d) => d.kind === kind).forEach((d, i) => {
            el(id).add(new Option(d.label || `${name} ${i + 1}`, d.deviceId));
          });
        });
      status('Choose a camera and microphone, then press Start.');
    } catch (error) {
      status(`Permission error: ${error.message}`);
    }
  };

  /** Play a stream in a detached, muted video element. */
  async function player(stream) {
    const video = document.createElement('video');
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    return video;
  }

  /** Stop every device track, the frame clock and the audio graph. */
  function release(active) {
    active.clock.terminate();
    active.streams.forEach((s) => s.getTracks().forEach((track) => track.stop()));
    active.audio.close();
  }

  el('pipStart').onclick = async () => {
    if (busy || session) return;
    busy = true;
    const active = { streams: [], clock: new Worker('rec-timer.js'), audio: new AudioContext() };
    try {
      const fps = Number(el('pipFps').value);
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: fps }, audio: true });
      active.streams.push(screen);

      const camId = el('pipCamera').value;
      const micId = el('pipMic').value;
      let camera = null;
      let mic = null;
      if (camId) {
        camera = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: camId } } });
        active.streams.push(camera);
      }
      if (micId) {
        mic = await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: { exact: micId }, noiseSuppression: true, echoCancellation: true },
        });
        active.streams.push(mic);
      }

      for (let n = 3; n > 0; n -= 1) {
        status(`Recording starts in ${n}…`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      if (screen.getVideoTracks()[0].readyState === 'ended') throw new Error('Screen sharing was stopped.');

      const screenVideo = await player(screen);
      const camVideo = camera && await player(camera);
      preview.width = screenVideo.videoWidth;
      preview.height = screenVideo.videoHeight;
      const paint = preview.getContext('2d');

      /** Composite one frame: the screen, then the webcam in the bottom-right corner. */
      const draw = () => {
        paint.drawImage(screenVideo, 0, 0, preview.width, preview.height);
        if (!camVideo) return;
        const size = Math.round(preview.width / 5);
        const circle = el('pipShape').value === 'circle';
        const h = circle ? size : Math.round(size * 0.75);
        const x = preview.width - size - 24;
        const y = preview.height - h - 24;
        // Center-crop the camera so it fills the frame without stretching.
        const sw = Math.min(camVideo.videoWidth, camVideo.videoHeight * (size / h));
        const sh = sw * (h / size);
        paint.save();
        paint.beginPath();
        if (circle) paint.arc(x + size / 2, y + h / 2, size / 2, 0, Math.PI * 2);
        else paint.rect(x, y, size, h);
        paint.clip();
        paint.drawImage(camVideo, (camVideo.videoWidth - sw) / 2, (camVideo.videoHeight - sh) / 2,
          sw, sh, x, y, size, h);
        paint.restore();
      };
      draw();
      active.clock.onmessage = draw;
      active.clock.postMessage(fps);

      // Mix shared-screen audio and microphone into one track.
      const output = preview.captureStream(fps);
      const sources = [screen, mic].filter((s) => s && s.getAudioTracks().length);
      if (sources.length) {
        const mix = active.audio.createMediaStreamDestination();
        sources.forEach((s) => active.audio.createMediaStreamSource(s).connect(mix));
        await active.audio.resume();
        output.addTrack(mix.stream.getAudioTracks()[0]);
      }
      active.streams.push(output);

      const chunks = [];
      let bytes = 0;
      let seconds = 0;
      const recorder = new MediaRecorder(output, { mimeType: 'video/webm' });
      recorder.ondataavailable = ({ data }) => {
        chunks.push(data);
        bytes += data.size;
        if (recorder.state === 'recording') seconds += 1; // One chunk per second.
        status(`${recorder.state === 'paused' ? 'Paused' : '● Recording'} · ${seconds}s · ${(bytes / 1048576).toFixed(1)} MB`);
      };
      recorder.onstop = () => {
        downloadBlob(new Blob(chunks, { type: 'video/webm' }), `Charlie-MJ-Recording-${stamp()}.webm`);
        release(active);
        session = null;
        buttons(false);
        el('pipPause').textContent = 'Pause';
        status('Saved to Downloads.');
      };
      // The browser's own "Stop sharing" control also ends the recording.
      screen.getVideoTracks()[0].onended = () => { if (recorder.state !== 'inactive') recorder.stop(); };

      recorder.start(1000);
      active.recorder = recorder;
      session = active;
      buttons(true);
    } catch (error) {
      release(active);
      status(`Could not start: ${error.message}`);
    } finally {
      busy = false;
    }
  };

  el('pipPause').onclick = () => {
    if (!session) return;
    const paused = session.recorder.state === 'paused';
    session.recorder[paused ? 'resume' : 'pause']();
    el('pipPause').textContent = paused ? 'Pause' : 'Resume';
    status(paused ? '● Recording' : 'Paused');
  };

  el('pipStop').onclick = () => { if (session) session.recorder.stop(); };

  // Warn before closing the tab would discard an unsaved recording.
  addEventListener('beforeunload', (event) => { if (session) event.preventDefault(); });
})();
