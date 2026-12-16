/** Worker clock: keeps frames drawing while the Studio tab is in the background. */
let timer = null;
onmessage = ({ data: fps }) => {
  clearInterval(timer);
  if (fps) timer = setInterval(() => postMessage(0), 1000 / fps);
};
