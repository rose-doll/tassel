const QUICK_MS = 380;
const CLOSE_BY = 28;

const controlUnder = (event) => event.target.closest?.('button, a, input, textarea, .bar, .stage') ?? null;

export function attachTapGuard(root) {
  let last = null;
  let blocking = false;

  const isStray = (event) => last && event.timeStamp - last.at < QUICK_MS
    && Math.hypot(event.clientX - last.x, event.clientY - last.y) < CLOSE_BY && controlUnder(event) !== last.control;

  function stop(event) {
    event.preventDefault();
    event.stopPropagation();
  }
  function onDown(event) {
    blocking = Boolean(isStray(event));
    if (blocking) stop(event);
  }
  function onClick(event) {
    if (!event.detail) return;
    if (blocking) { stop(event); return; }
    last = { at: event.timeStamp, x: event.clientX, y: event.clientY, control: controlUnder(event) };
  }

  root.addEventListener('pointerdown', onDown, true);
  root.addEventListener('click', onClick, true);
  return () => {
    root.removeEventListener('pointerdown', onDown, true);
    root.removeEventListener('click', onClick, true);
  };
}
