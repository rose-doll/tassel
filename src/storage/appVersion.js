import { UPDATE } from '../config/appConfig.js';
import { isTimeToLook, isVersionReady } from '../core/updateRules.js';
import { createSignal } from '../state/changeSignal.js';
import { whileNoEditIsOpen } from './editLock.js';

const WORKER_FILE = './serviceWorker.js';
const SWITCH_MARK = 'tassel-switch';

const pause = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });

async function within(seconds, promise) {
  let timer = 0;
  const limit = new Promise((resolve) => { timer = setTimeout(resolve, seconds * 1000, null); });
  try { return await Promise.race([promise, limit]); } finally { clearTimeout(timer); }
}

function createSwitchMark(openMemory) {
  return {
    take() {
      try {
        const memory = openMemory();
        const stage = memory.getItem(SWITCH_MARK);
        memory.removeItem(SWITCH_MARK);
        return stage;
      } catch { return 'unknown'; }
    },
    leave(stage) {
      try { openMemory().setItem(SWITCH_MARK, stage); } catch (error) { console.warn('The switch could not be noted', error); }
    },
  };
}

export function createAppVersion({
  workers, limits = UPDATE, clock = Date.now, page = document, network = window, openMemory = () => sessionStorage, whileQuiet = whileNoEditIsOpen,
}) {
  const signal = createSignal();
  const mark = createSwitchMark(openMemory);
  const markAtStart = mark.take();
  const watched = [];
  let registration = null;
  let isControlled = Boolean(workers?.controller);
  let isReplaced = false;
  let isSwitching = false;
  let isStopped = false;
  let lastLooked = null;

  const tell = () => signal.notify();
  function onNewController() {
    isReplaced ||= isControlled || isSwitching;
    isControlled = true;
    tell();
  }
  function watch(target, name, listener) {
    if (!target || isStopped) return;
    target.addEventListener(name, listener);
    watched.push(() => target.removeEventListener(name, listener));
  }
  const watchWorker = (worker) => watch(worker, 'statechange', tell);
  function onDownload() {
    watchWorker(registration.installing);
    tell();
  }

  async function look() {
    tell();
    if (page.hidden || !registration?.active || !isTimeToLook(lastLooked, clock(), limits.lookAgainMinutes)) return;
    const before = lastLooked;
    lastLooked = clock();
    try { await registration.update(); } catch { lastLooked = before; }
  }

  function ask(worker, mayAct) {
    const { port1, port2 } = new MessageChannel();
    const answer = new Promise((resolve) => { port1.onmessage = ({ data }) => resolve(data); });
    worker.postMessage({ type: 'switch-version', mayAct, until: clock() + limits.answerSeconds * 1000 }, [port2]);
    return within(limits.answerSeconds, answer).then((said) => said ?? 'unanswered').finally(() => port1.close());
  }

  async function waitForSwitch(seconds) {
    let off = () => {};
    const switched = new Promise((resolve) => { off = signal.subscribe(() => { if (isReplaced) resolve('switched'); }); });
    try { return isReplaced ? 'switched' : await within(seconds, switched) ?? 'slow'; } finally { off(); }
  }

  async function whileSwitching(work) {
    if (!registration?.waiting) return isReplaced ? 'switched' : 'gone';
    let outcome = null;
    isSwitching = true;
    try {
      outcome = await work(registration.waiting);
      return outcome;
    } finally {
      isSwitching = false;
      if (outcome !== 'switched' && outcome !== 'agreed') mark.take();
    }
  }

  async function switchWhenQuiet(waiting, triesLeft = limits.quietTries) {
    let outcome = null;
    mark.leave('switched');
    await whileQuiet(async () => {
      outcome = await ask(waiting, true);
      if (outcome !== 'switching') return;
      mark.leave('agreed');
      outcome = await waitForSwitch(limits.hurrySeconds);
      if (outcome === 'slow') outcome = 'agreed'; else mark.leave('switched');
    });
    outcome ??= await ask(waiting, false);
    if (outcome !== 'busy' || triesLeft <= 1) return outcome;
    await pause(limits.quietSeconds);
    return switchWhenQuiet(waiting, triesLeft - 1);
  }
  const switchOver = () => whileSwitching((waiting) => switchWhenQuiet(waiting));

  const finishSwitch = () => whileSwitching(async () => {
    let outcome = null;
    await whileQuiet(async () => { outcome = await waitForSwitch(limits.switchSeconds); });
    if (outcome === 'switched') mark.leave('switched');
    return outcome ?? 'busy';
  });

  watch(workers, 'controllerchange', onNewController);
  return {
    markAtStart,
    get isReplaced() { return isReplaced; },
    get isReady() { return isVersionReady({ isReplaced, waiting: registration?.waiting, active: registration?.active }); },
    subscribe: signal.subscribe,
    switchOver, finishSwitch,
    async find() {
      if (workers) registration = await within(limits.findSeconds, workers.getRegistration()) ?? null;
    },
    async keepLooking() {
      if (!workers) return;
      registration = await workers.register(WORKER_FILE);
      watch(registration, 'updatefound', onDownload);
      watchWorker(registration.installing);
      watchWorker(registration.waiting);
      watch(page, 'visibilitychange', look);
      watch(network, 'online', look);
      await look();
    },
    stop() {
      isStopped = true;
      watched.splice(0).forEach((off) => off());
      signal.clear();
    },
  };
}
