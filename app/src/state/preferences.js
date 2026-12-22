import { createSignal } from './changeSignal.js';

const PLACE = 'tassel-preferences';
const DEFAULTS = { tapSounds: true, timelineZoom: null, exportChoice: null, favourites: {}, recents: {}, looks: [], backups: { kept: {}, since: null } };

function remembered() {
  try { return JSON.parse(localStorage.getItem(PLACE) ?? '{}') ?? {}; } catch { return {}; }
}

export function createPreferences() {
  const signal = createSignal();
  let unkept = false;
  let values = { ...DEFAULTS, ...remembered() };
  window.addEventListener('storage', ({ key }) => {
    if (key !== PLACE) return;
    values = { ...values, ...remembered() };
    signal.notify(values);
  });
  return {
    get values() { return values; },
    subscribe: signal.subscribe,
    set(name, value) {
      const stored = unkept ? {} : remembered();
      values = { ...values, ...stored, [name]: value };
      try { localStorage.setItem(PLACE, JSON.stringify(values)); unkept = false; } catch { unkept = true; }
      signal.notify(values);
    },
  };
}
