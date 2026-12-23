const LIMIT_MS = 1500;

export function createVideoWaker(video, onSettled = () => {}) {
  let turn = 0;
  let timer = 0;
  let waking = false;

  function settle(mine) {
    if (mine !== turn || !waking) return;
    clearTimeout(timer);
    waking = false;
    if (document.hidden) video.pause();
    onSettled();
  }

  async function wake() {
    turn += 1;
    clearTimeout(timer);
    waking = false;
    if (!video.paused) return;
    const mine = turn;
    waking = true;
    timer = setTimeout(() => settle(mine), LIMIT_MS);
    try {
      await video.play();
    } catch (error) {
      if (error.name !== 'AbortError') console.warn('This video has no picture until it is played', error);
    }
    settle(mine);
  }

  video.addEventListener('loadedmetadata', wake);
  return {
    get waking() { return waking; },
    cancel() { turn += 1; clearTimeout(timer); waking = false; },
    destroy() {
      this.cancel();
      video.removeEventListener('loadedmetadata', wake);
    },
  };
}
