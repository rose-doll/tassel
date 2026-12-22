const STUCK_MS = 20000;
const CHECK_MS = 1000;

export class ExportInterrupted extends Error {
  name = 'ExportInterrupted';
}

export function createExportWatch(page = document, stuckMs = STUCK_MS, checkMs = CHECK_MS) {
  let left = page.hidden;
  let waitingSince = performance.now();
  let giveUp;
  const interrupted = new Promise((_, reject) => { giveUp = reject; });
  interrupted.catch(() => {});
  const onVisibility = () => { left = true; waitingSince = performance.now(); };
  page.addEventListener('visibilitychange', onVisibility);
  const timer = setInterval(() => {
    if (left && !page.hidden && performance.now() - waitingSince > stuckMs) giveUp(new ExportInterrupted('The video stopped moving'));
  }, checkMs);
  return {
    interrupted,
    moved() { waitingSince = performance.now(); },
    get left() { return left; },
    stop() { clearInterval(timer); page.removeEventListener('visibilitychange', onVisibility); },
  };
}
