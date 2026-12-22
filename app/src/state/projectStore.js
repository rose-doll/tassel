import { APP } from '../config/appConfig.js';
import { createSignal } from './changeSignal.js';

export function createProjectStore(initial) {
  const signal = createSignal();
  let project = initial;
  let past = [];
  let future = [];
  let openStep = null;

  const commit = (next) => {
    project = next;
    signal.notify(project);
  };

  return {
    get project() { return project; },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; },
    subscribe: signal.subscribe,
    couldShow: (test) => [...past, project, ...future].some(test),
    apply(edit, step = null) {
      const next = edit(project);
      if (next === project) return;
      if (!step || step !== openStep) past = [...past, project].slice(-APP.maxHistory);
      openStep = step;
      future = [];
      commit({ ...next, updatedAt: Date.now() });
    },
    endStep() { openStep = null; },
    undo() {
      if (!past.length) return;
      future = [project, ...future];
      const previous = past[past.length - 1];
      past = past.slice(0, -1);
      openStep = null;
      commit(previous);
    },
    redo() {
      if (!future.length) return;
      past = [...past, project];
      const [next, ...rest] = future;
      future = rest;
      openStep = null;
      commit(next);
    },
    destroy: signal.clear,
  };
}
