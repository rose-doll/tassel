import { createSignal } from './changeSignal.js';

export function createKeyClipboard() {
  const signal = createSignal();
  let held = null;
  let curve = null;
  return {
    get held() { return held; },
    hold(keys) { held = keys; signal.notify(held); },
    get curve() { return curve; },
    holdCurve(ease) { curve = ease; signal.notify(held); },
    subscribe: signal.subscribe,
    destroy: signal.clear,
  };
}
