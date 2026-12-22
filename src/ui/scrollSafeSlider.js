import { isApple } from './deviceKind.js';

const SIDEWAYS = 8;

export function keepStillWhileScrolling(input, { isNeeded = !isApple() } = {}) {
  if (!isNeeded) return;
  let touch = null;
  let isScrolling = false;

  function letThrough() {
    const { wanted } = touch;
    touch = null;
    if (wanted === null) return;
    input.value = wanted;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function hold(event) {
    if (!touch && !isScrolling) return;
    if (touch) touch.wanted = input.value;
    event.stopImmediatePropagation();
  }

  input.addEventListener('pointerdown', ({ pointerType, clientX, clientY }) => {
    isScrolling = false;
    touch = pointerType === 'touch' ? { x: clientX, y: clientY, before: input.value, wanted: null } : null;
  });
  input.addEventListener('pointermove', ({ clientX, clientY }) => {
    if (!touch) return;
    const across = Math.abs(clientX - touch.x);
    if (across >= SIDEWAYS && across > Math.abs(clientY - touch.y)) letThrough();
  });
  input.addEventListener('pointerup', () => { if (touch) letThrough(); });
  input.addEventListener('pointercancel', () => {
    if (!touch) return;
    input.value = touch.before;
    touch = null;
    isScrolling = true;
  });
  input.addEventListener('keydown', () => { touch = null; isScrolling = false; });
  input.addEventListener('input', hold);
  input.addEventListener('change', hold);
}
