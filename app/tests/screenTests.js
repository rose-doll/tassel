import { waysToKeep } from '../src/core/waysToKeep.js';
import { attachBackButton } from '../src/ui/backButton.js';
import { hasDialog, showDialog, stepBackFromDialog } from '../src/ui/dialogStack.js';
import { openMenu } from '../src/ui/menuDialog.js';
import { createExportWatch } from '../src/ui/exportWatch.js';
import { attachScreenAwake } from '../src/ui/screenAwake.js';
import { same, test, report } from './testRunner.js';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const waitFor = async (check) => { for (let i = 0; i < 1000 && !check(); i += 1) await wait(10); };
const createPage = () => Object.assign(new EventTarget(), {
  hidden: false, turn(hidden) { this.hidden = hidden; this.dispatchEvent(new Event('visibilitychange')); },
});

test('every device gets a way to save that works there', () => {
  const ways = (canShare, onApple, installed) => waysToKeep({ canShare, onApple, installed }).join();
  same([ways(true, false, true), ways(true, false, false), ways(false, false, true)], ['download,share', 'download,share', 'download']);
  same([ways(true, true, true), ways(true, true, false), ways(false, true, true)], ['share', 'share,download', 'download']);
});

function createPast(page) {
  const entries = [null];
  let at = 0;
  let left = false;
  const move = (step) => {
    if (at + step < 0) { left = true; return; }
    if (at + step >= entries.length) return;
    at += step;
    setTimeout(() => page.dispatchEvent(new Event('popstate')), 1);
  };
  return {
    get state() { return entries[at]; }, get depth() { return at; }, get left() { return left; },
    pushState(state) { entries.splice(at + 1, Infinity, state); at += 1; }, back: () => move(-1), forward: () => move(1),
  };
}
test('the back button closes one thing at a time, then leaves from the main menu', async () => {
  const page = new EventTarget();
  const past = createPast(page);
  let open = [];
  const button = attachBackButton({ canGoBack: () => open.length > 0, goBack: () => { open.pop(); button.settle(); }, page, past });
  same([past.depth, past.left], [0, false]);
  open = ['edit', 'panel', 'window'];
  button.settle();
  const seen = [];
  for (let press = 0; press < 3; press += 1) {
    past.back();
    await waitFor(() => open.length === 2 - press && past.depth === 1);
    seen.push([open.length, past.depth]);
  }
  same(seen, [[2, 1], [1, 1], [0, 1]]);
  await waitFor(() => past.depth === 0);
  same([past.depth, past.left], [0, false]);
  past.back();
  same(past.left, true);
  button.destroy();
});
test('a back press goes to the window that is still open, not one that just closed', () => {
  const asked = [];
  const [under, over] = ['under', 'over'].map((name) => {
    const dialog = document.createElement('dialog');
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); asked.push(name); });
    dialog.addEventListener('close', () => dialog.remove());
    showDialog(dialog);
    return dialog;
  });
  stepBackFromDialog();
  over.close();
  stepBackFromDialog();
  under.close();
  same([asked, hasDialog(), stepBackFromDialog()], [['over', 'under'], false, false]);
});
test('lifting the finger that opened a menu picks nothing', async () => {
  const chosen = openMenu({ label: 'Test menu', actions: [{ id: 'first', icon: 'copy', label: 'First' }] });
  const row = document.querySelector('dialog[aria-label="Test menu"] .menu-row');
  row.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  await wait(30);
  same(row.isConnected && row.closest('dialog').open, true);
  row.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  row.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  same(await chosen, 'first');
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
test('a stuck export is only called stopped after she left and came back, and a slow start is not', async () => {
  const outcome = async (act, begun = true) => {
    const page = createPage();
    const watch = createExportWatch(page, 40, 5, 60000);
    if (begun) watch.moved();
    act(page);
    const result = await Promise.race([watch.interrupted.catch((error) => error.name), wait(120).then(() => 'still going')]);
    watch.stop();
    return result;
  };
  same(await Promise.all([outcome(() => {}), outcome((page) => page.turn(true)), outcome((page) => { page.turn(true); page.turn(false); }), outcome((page) => { page.turn(true); page.turn(false); }, false)]),
    ['still going', 'still going', 'ExportInterrupted', 'still going']);
});
report();
