import { createSignal } from './changeSignal.js';

export function createKeyClipboard() {
  const signal = createSignal();
  let held = null;
  return {
    get held() { return held; },
    hold(keys) { held = keys; signal.notify(held); },
    subscribe: signal.subscribe,
    destroy: signal.clear,
  };
}
