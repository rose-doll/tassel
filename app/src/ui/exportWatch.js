import { ExportInterrupted } from '../export/exportInterrupted.js';

const STUCK_MS = 20000;
const PREPARING_MS = 180000;
const CHECK_MS = 1000;

export function createExportWatch(page = document, stuckMs = STUCK_MS, checkMs = CHECK_MS, preparingMs = PREPARING_MS) {
  let left = page.hidden;
  let limitMs = preparingMs;
  let waitingSince = performance.now();
  let giveUp;
  const interrupted = new Promise((_, reject) => { giveUp = reject; });
  interrupted.catch(() => {});
  const onVisibility = () => { left = true; waitingSince = performance.now(); };
  page.addEventListener('visibilitychange', onVisibility);
  const timer = setInterval(() => {
    if (left && !page.hidden && performance.now() - waitingSince > limitMs) giveUp(new ExportInterrupted('The video stopped moving'));
  }, checkMs);
  return {
    interrupted,
    moved() { limitMs = stuckMs; waitingSince = performance.now(); },
    get left() { return left; },
    stop() { clearInterval(timer); page.removeEventListener('visibilitychange', onVisibility); },
  };
}
