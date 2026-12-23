import { TIMELINE_ZOOM } from '../config/appConfig.js';
import { createSignal } from './changeSignal.js';

const CLOSED = { selectedId: null, cutAfterId: null, panel: null, typing: false };

export function createEditorSession({ zoom = null } = {}) {
  const signal = createSignal();
  let state = { ...CLOSED, property: 'position', watching: false, asking: false, performing: false, zoom: zoom ?? TIMELINE_ZOOM.start };
  let answer = null;
  let toucher = null;
  const change = (patch) => {
    if (Object.entries(patch).every(([name, value]) => state[name] === value)) return;
    state = { ...state, ...patch };
    signal.notify(state);
  };
  return {
    get state() { return state; },
    subscribe: signal.subscribe,
    select(selectedId) { change(selectedId === state.selectedId ? { cutAfterId: null } : { ...CLOSED, selectedId }); },
    selectInPanel(selectedId, panel) { change({ ...CLOSED, selectedId, panel }); },
    openCut(clipId) { change({ selectedId: null, cutAfterId: clipId, panel: 'transitions' }); },
    openPanel(panel, { typing = false } = {}) { change({ panel, typing }); },
    closePanel() { change({ panel: null, cutAfterId: null, typing: false }); },
    askForPoint(run) { answer = run; change({ asking: Boolean(run) }); },
    givePoint(point) { const run = answer; answer = null; change({ asking: false }); run?.(point); },
    takeTouches(run) { toucher = run; change({ performing: Boolean(run) }); },
    touch(kind, finger, point) { toucher?.(kind, finger, point); },
    watch(watching) { change({ watching }); },
    setProperty(property) { change({ property }); },
    setZoom(zoom) { change({ zoom: Math.min(Math.max(zoom, TIMELINE_ZOOM.min), TIMELINE_ZOOM.max) }); },
    destroy: signal.clear,
  };
}
