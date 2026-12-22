import { createExportWatch } from '../src/ui/exportWatch.js';
import { attachScreenAwake } from '../src/ui/screenAwake.js';
import { same, test, report } from './testRunner.js';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const createPage = () => Object.assign(new EventTarget(), {
  hidden: false, turn(hidden) { this.hidden = hidden; this.dispatchEvent(new Event('visibilitychange')); },
});

test('the screen is held while showing, and again on coming back', async () => {
  const page = createPage();
  const locks = [];
  let refuse = false;
  const power = { async request() {
    if (refuse) throw new Error('low power');
    const lock = { released: false, async release() { this.released = true; } };
    locks.push(lock);
    return lock;
  } };
  const counts = [];
  const count = async () => { await wait(1); counts.push(locks.length); };
  const detach = attachScreenAwake(page, power);
  await count();
  page.dispatchEvent(new Event('pointerdown')); await count();
  locks[0].released = true;
  page.turn(true); await count();
  refuse = true; page.turn(false); await count();
  refuse = false; page.dispatchEvent(new Event('pointerdown')); await count();
  detach();
  page.turn(false); await count();
  same([counts, locks[1].released], [[1, 1, 1, 1, 2, 2], true]);
});
test('a stuck export is only called stopped after she left and came back', async () => {
  const outcome = async (act) => {
    const page = createPage();
    const watch = createExportWatch(page, 40, 5);
    act(page);
    const result = await Promise.race([watch.interrupted.catch((error) => error.name), wait(120).then(() => 'still going')]);
    watch.stop();
    return result;
  };
  same(await Promise.all([outcome(() => {}), outcome((page) => page.turn(true)), outcome((page) => { page.turn(true); page.turn(false); })]),
    ['still going', 'still going', 'ExportInterrupted']);
});
report();
