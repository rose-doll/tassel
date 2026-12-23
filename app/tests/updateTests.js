import { isTimeToLook, isVersionReady, updateStep } from '../src/core/updateRules.js';
import { createAppVersion } from '../src/storage/appVersion.js';
import { createAppUpdate } from '../src/ui/appUpdate.js';
import { same, test, report } from './testRunner.js';

const LIMITS = { lookAgainMinutes: 15, findSeconds: 0.05, answerSeconds: 0.05, quietTries: 3, quietSeconds: 0.01, hurrySeconds: 0.05, switchSeconds: 0.05, reopenSeconds: 60 };
const MINUTE = 60000;
const pause = (ms = 1) => new Promise((resolve) => { setTimeout(resolve, ms); });

function createMemory() {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key), get mark() { return kept.get('tassel-switch') ?? null; } };
}

function createWorld({ answer = 'switching', changes = true, isControlled = true, hasWaiting = true, memory = createMemory(), whileQuiet = (run) => run() } = {}) {
  const asked = [];
  const workers = Object.assign(new EventTarget(), { controller: isControlled ? {} : null });
  const registration = Object.assign(new EventTarget(), { active: {}, installing: null, waiting: null, looks: 0, async update() { this.looks += 1; } });
  const change = () => { registration.waiting = null; workers.dispatchEvent(new Event('controllerchange')); };
  const worker = Object.assign(new EventTarget(), {
    postMessage(message, [port]) {
      asked.push(message.mayAct);
      if (answer) port.postMessage(message.mayAct || answer === 'others' ? answer : 'busy');
      if (answer === 'switching' && message.mayAct && changes) setTimeout(change, 5);
    },
  });
  if (hasWaiting) registration.waiting = worker;
  Object.assign(workers, { getRegistration: async () => registration, register: async () => registration });
  const page = Object.assign(new EventTarget(), { hidden: false });
  const network = new EventTarget();
  const time = { now: 1000 * MINUTE };
  const version = createAppVersion({ workers, limits: LIMITS, clock: () => time.now, page, network, openMemory: () => memory, whileQuiet });
  const seen = { reopened: 0, problems: [], busy: [] };
  const notices = { busy: (message) => seen.busy.push(message), problem: (message) => seen.problems.push(message) };
  const free = { is: true };
  const isFree = () => free.is && !seen.busy.at(-1);
  const update = createAppUpdate({ version, notices, isFree, limits: LIMITS, reopen: () => { seen.reopened += 1; } });
  return { asked, change, free, memory, network, page, registration, seen, time, update, version, worker };
}

test('a new version is looked for again only after a while, or when the clock went back', () => {
  same([isTimeToLook(null, 0, 15), isTimeToLook(0, 14 * MINUTE, 15), isTimeToLook(0, 15 * MINUTE, 15), isTimeToLook(9, 3, 15)], [true, false, true, true]);
});
test('a first install is not a new version', () => {
  const ready = (waiting, active, isReplaced = false) => isVersionReady({ isReplaced, waiting, active });
  same([ready(null, null), ready({}, null), ready(null, {}), ready({}, {}), ready(null, {}, true)], [false, false, false, true, true]);
});
test('a switch waits until nothing is open, and never repeats itself', () => {
  const step = (change) => updateStep({ isReady: true, isReplaced: false, isFree: true, ...change });
  same([step({}), step({ isReplaced: true }), step({ isReady: false }), step({ isFree: false }), step({ isFree: false, isReplaced: true }), step({ mark: 'switched' }), step({ mark: 'unknown' }), step({ mark: 'agreed' }), step({ mark: 'agreed', isReady: false }), step({ mark: 'switched', isReady: false })],
    ['switch', 'reopen', 'wait', 'wait', 'wait', 'wait', 'wait', 'finish', 'reopen', 'wait']);
});
test('a version found at start is switched to once, and not again on the next start', async () => {
  const first = createWorld();
  same([await first.update.switchAtStart(), first.seen, first.asked, first.memory.mark], [true, { reopened: 1, problems: [], busy: ['Updating Tassel'] }, [true], 'switched']);
  const second = createWorld({ memory: first.memory });
  same([await second.update.switchAtStart(), second.seen.reopened, second.asked, second.update.isWanted, second.memory.mark], [false, 0, [], true, null]);
  const third = createWorld({ memory: first.memory });
  same(await third.update.switchAtStart(), true);
  [first, second, third].forEach(({ update }) => update.destroy());
});
test('start goes on as before when there is nothing to switch to', async () => {
  same(await createWorld({ hasWaiting: false }).update.switchAtStart(), false);
  const closed = createWorld();
  closed.registration.active = null;
  same(await closed.update.switchAtStart(), false);
  const none = createAppVersion({ workers: undefined, limits: LIMITS, openMemory: createMemory });
  await none.find();
  await none.keepLooking();
  same([none.isReady, none.isReplaced], [false, false]);
  const blocked = createAppVersion({ workers: undefined, limits: LIMITS, openMemory: () => { throw new Error('blocked'); } });
  same(blocked.markAtStart, 'unknown');
});
test('start does not hang when the browser never answers', async () => {
  const silent = createWorld({ answer: null });
  same([await silent.update.switchAtStart(), silent.seen.reopened, silent.seen.busy.at(-1), silent.memory.mark], [false, 0, null, null]);
});
test('a slow switch is hurried by one reopening, then waited for, then given up', async () => {
  const slow = createWorld({ changes: false });
  same([await slow.update.switchAtStart(), slow.seen.reopened, slow.memory.mark], [true, 1, 'agreed']);
  const { memory } = slow;
  const next = createWorld({ memory });
  setTimeout(next.change, 10);
  same([await next.update.switchAtStart(), next.seen.reopened, next.asked, memory.mark], [true, 1, [], 'switched']);
  memory.setItem('tassel-switch', 'agreed');
  const done = createWorld({ memory, hasWaiting: false });
  same([await done.update.switchAtStart(), done.seen.reopened, memory.mark], [true, 1, null]);
  memory.setItem('tassel-switch', 'agreed');
  const never = createWorld({ memory });
  same([await never.update.switchAtStart(), never.seen.reopened, never.seen.busy.at(-1), never.update.isWanted, memory.mark], [false, 0, null, true, null]);
  [slow, next, done, never].forEach(({ update }) => update.destroy());
});
test('reopening is asked for again if the page is still there', async () => {
  let asked = 0;
  const version = { isReady: true, isReplaced: true, markAtStart: null, subscribe: () => () => {}, find: async () => {}, stop() {} };
  const update = createAppUpdate({ version, notices: {}, isFree: () => true, limits: { reopenSeconds: 0.02 }, reopen: () => { asked += 1; } });
  same([await update.switchAtStart(), asked], [true, 1]);
  for (let i = 0; i < 200 && asked < 3; i += 1) await pause(10);
  update.destroy();
  same(asked >= 3, true);
});
test('other windows stop the switch, and pressing Update says so', async () => {
  const world = createWorld({ answer: 'others' });
  same([await world.update.switchAtStart(), world.seen.problems], [false, []]);
  await world.update.switchNow();
  same([world.seen.problems, world.seen.reopened, world.update.isWanted, world.seen.busy.at(-1)], [['Close the other Tassel windows first.'], 0, true, null]);
});
test('an edit held open stops the switch even if the worker sees one window', async () => {
  const world = createWorld({ whileQuiet: async () => {} });
  await world.version.find();
  await world.update.switchNow();
  same([world.asked, world.seen.reopened, world.seen.problems], [[false, false, false], 0, ['Tassel is still working. Try again in a moment.']]);
  let turn = 0;
  const soon = createWorld({ whileQuiet: async (run) => { turn += 1; if (turn === 2) await run(); } });
  await soon.version.find();
  await soon.update.switchNow();
  same([soon.asked, soon.seen.reopened, soon.seen.problems], [[false, true], 1, []]);
  soon.update.destroy();
});
test('pressing Update does nothing while something is open', async () => {
  const world = createWorld();
  await world.version.find();
  world.free.is = false;
  await world.update.switchNow();
  same([world.asked, world.seen.busy], [[], []]);
});
test('a change of version from outside reopens the main menu but never an edit', async () => {
  const [menu, edit, first] = [createWorld(), createWorld(), createWorld({ isControlled: false })];
  edit.free.is = false;
  [menu, edit, first].forEach((world) => world.change());
  same([menu, edit, first].map(({ seen, version }) => [seen.reopened, version.isReplaced]), [[1, true], [0, true], [0, false]]);
  edit.free.is = true;
  await edit.update.switchNow();
  same([edit.seen.reopened, edit.asked], [1, []]);
  [menu, edit, first].forEach(({ update }) => update.destroy());
});
test('looking again follows the interval, and a failed look does not count', async () => {
  const world = createWorld({ hasWaiting: false });
  const { page, registration, time, network } = world;
  await world.update.keepLooking();
  const counts = [registration.looks];
  const back = async (minutes, target = page, name = 'visibilitychange') => {
    time.now += minutes * MINUTE;
    target.dispatchEvent(new Event(name));
    await pause();
    counts.push(registration.looks);
  };
  await back(14);
  await back(1);
  registration.update = async function fail() { this.looks += 1; throw new Error('offline'); };
  await back(15);
  await back(0, network, 'online');
  page.hidden = true;
  await back(60);
  page.hidden = false;
  world.update.destroy();
  await back(60);
  same(counts, [1, 1, 2, 3, 4, 4, 4]);
});
test('the menu hears when a download finishes', async () => {
  const world = createWorld({ hasWaiting: false });
  await world.update.keepLooking();
  const heard = [];
  world.update.subscribe(() => heard.push(world.update.isWanted));
  world.registration.installing = world.worker;
  world.registration.dispatchEvent(new Event('updatefound'));
  Object.assign(world.registration, { installing: null, waiting: world.worker });
  world.worker.dispatchEvent(new Event('statechange'));
  same([heard, world.seen.reopened], [[false, true], 0]);
});

async function startWorker(self, caches, network) {
  const listeners = {};
  const code = await (await fetch('./serviceWorker.js')).text();
  const world = { addEventListener: (name, listener) => { listeners[name] = listener; }, registration: { scope: 'https://a.test/tassel/' }, location: { origin: 'https://a.test' }, ...self };
  new Function('self', 'caches', 'fetch', code)(world, caches, network);
  return listeners;
}
async function askWorker(windows, message, { hasSource = true } = {}) {
  const said = [];
  let skipped = 0;
  const listeners = await startWorker({ clients: { matchAll: async () => windows }, skipWaiting: async () => { skipped += 1; } });
  let work = null;
  listeners.message({ data: message, source: hasSource ? { id: 'me' } : null, ports: [{ postMessage: (answer) => said.push(answer) }], waitUntil: (promise) => { work = promise; } });
  await work;
  return [said, skipped];
}
test('the worker counts the windows itself before it switches', async () => {
  const [me, other, elsewhere] = [{ id: 'me', url: 'https://a.test/tassel/' }, { id: 'b', url: 'https://a.test/tassel/?x' }, { id: 'c', url: 'https://a.test/another/' }];
  const please = { type: 'switch-version', mayAct: true, until: Date.now() + 60 * MINUTE };
  same(await askWorker([me], please), [['switching'], 1]);
  same(await askWorker([me, elsewhere], please), [['switching'], 1]);
  same(await askWorker([me, other], please), [['others'], 0]);
  same(await askWorker([me], please, { hasSource: false }), [['others'], 0]);
  same(await askWorker([me, other], { ...please, mayAct: false }), [['others'], 0]);
  same(await askWorker([me], { ...please, mayAct: false }), [['busy'], 0]);
  same(await askWorker([me], { ...please, until: Date.now() - 1 }), [['late'], 0]);
  same(await askWorker([me], { type: 'something else' }), [[], 0]);
  same(await askWorker([me], undefined), [[], 0]);
});
test('the worker answers from the kept files, whatever follows the question mark', async () => {
  const kept = { '/tassel/': 'the page', '/tassel/src/main.js': 'the code' };
  const listeners = await startWorker({}, { open: async () => ({ match: async (path) => kept[path] }) }, async () => 'the network');
  const get = (url, method = 'GET') => {
    let answer = 'left alone';
    listeners.fetch({ request: { url, method }, respondWith: (given) => { answer = given; } });
    return answer;
  };
  const urls = ['https://a.test/tassel/', 'https://a.test/tassel/?from=home', 'https://a.test/tassel/src/main.js?v=2#top', 'https://a.test/tassel/new.js', 'https://b.test/tassel/'];
  same([...await Promise.all(urls.map((url) => get(url))), get(urls[0], 'POST')], ['the page', 'the page', 'the code', 'the network', 'left alone', 'left alone']);
});
test('a lost file is kept again only when it belongs to this version', async () => {
  const integrity = `sha256-${btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('right')))))}`;
  const list = JSON.stringify(['./', './src/a.js', './src/b.js', './src/c.js'].map((file) => ({ file, integrity })));
  const served = { '/tassel/': 'right', '/tassel/src/a.js': 'right', '/tassel/src/b.js': 'newer', '/tassel/src/c.js': 'right', '/tassel/other.js': 'right' };
  const keptAfter = async (keptList) => {
    const kept = new Map();
    const files = { match: async (path) => (path === './offline-files.json' ? keptList && new Response(keptList) : kept.get(path)), put: async (path, answer) => { kept.set(path, await answer.text()); } };
    const listeners = await startWorker({}, { open: async () => files }, async ({ url }) => new Response(served[new URL(url).pathname], { status: url.endsWith('c.js') ? 503 : 200 }));
    const answers = await Promise.all(Object.keys(served).map(async (path) => {
      let answer = null;
      const work = [];
      listeners.fetch({ request: { url: `https://a.test${path}`, method: 'GET' }, respondWith: (given) => { answer = given; }, waitUntil: (given) => work.push(given) });
      const text = await (await answer).text();
      await Promise.all(work);
      return text;
    }));
    return [answers, [...kept]];
  };
  same(await keptAfter(list), [Object.values(served), [['/tassel/', 'right'], ['/tassel/src/a.js', 'right']]]);
  same(await keptAfter(null), [Object.values(served), []]);
});
report();
