const HOLD_MS = 420;
const SLOP = 8;

export function attachLongPress(node, run) {
  let press = null;
  let held = false;
  const cancel = () => { clearTimeout(press?.timer); press = null; };
  node.addEventListener('pointerdown', (event) => {
    held = false;
    cancel();
    press = { x: event.clientX, y: event.clientY, timer: setTimeout(() => { press = null; held = true; run(); }, HOLD_MS) };
  });
  node.addEventListener('pointermove', (event) => {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > SLOP) cancel();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) => node.addEventListener(name, cancel));
  node.addEventListener('contextmenu', (event) => event.preventDefault());
  node.addEventListener('click', (event) => {
    if (!held) return;
    held = false;
    event.stopImmediatePropagation();
  }, true);
}
