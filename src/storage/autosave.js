import { createSignal } from '../state/changeSignal.js';
import { projectDatabase } from './projectDatabase.js';

const SAVE_DELAY_MS = 600;
const LONGEST_WAIT_MS = 1000;
const RETRY_DELAY_MS = 6000;

export function createAutosave(store, takeCover) {
  const signal = createSignal();
  let timer = 0;
  let waitingSince = 0;
  let status = 'saved';
  let cover = store.project.cover ?? null;
  let stopped = false;
  let latest = Promise.resolve();

  function become(next) {
    if (status === next) return;
    const previous = status;
    status = next;
    signal.notify(status, previous);
  }

  function freshCover() {
    try { return takeCover() ?? cover; } catch (error) { console.warn('No new cover', error); return cover; }
  }

  async function write() {
    const { project } = store;
    try {
      cover = freshCover();
      await projectDatabase.saveProject({ ...project, cover });
      if (store.project === project) become('saved');
      return true;
    } catch (error) {
      console.error('Autosave failed', error);
      become('unsaved');
      if (!stopped) { clearTimeout(timer); timer = setTimeout(save, RETRY_DELAY_MS); }
      return false;
    }
  }

  function save() {
    clearTimeout(timer);
    timer = 0;
    waitingSince = 0;
    latest = latest.then(write);
    return latest;
  }

  async function saveFully() {
    while (await save()) if (status === 'saved') return true;
    return false;
  }

  const saveInHaste = () => { projectDatabase.saveProject({ ...store.project, cover }).catch((error) => console.error('The last change was not saved', error)); };

  const off = store.subscribe(() => {
    clearTimeout(timer);
    waitingSince ||= performance.now();
    const waited = performance.now() - waitingSince;
    timer = setTimeout(save, Math.max(0, Math.min(SAVE_DELAY_MS, LONGEST_WAIT_MS - waited)));
    if (status !== 'unsaved') become('saving');
  });
  const onHide = () => { if (document.hidden && status !== 'saved') save(); };
  const onLeavePage = () => { if (status !== 'saved') saveInHaste(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onLeavePage);

  return {
    save,
    saveFully,
    get status() { return status; },
    subscribe: signal.subscribe,
    stop() {
      if (!stopped && status === 'saving') saveInHaste();
      stopped = true;
      clearTimeout(timer);
      off();
      signal.clear();
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onLeavePage);
    },
  };
}
