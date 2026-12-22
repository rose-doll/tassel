import { cardToShow, isHomeScreenAdviceWanted, isInstallWanted } from '../src/core/menuCardRules.js';
import { createSignal } from '../src/state/changeSignal.js';
import { createInstallOffer } from '../src/ui/installOffer.js';
import { actionCard, createMenuCards } from '../src/ui/menuCards.js';
import { same, test, report } from './testRunner.js';

function createSource(isWanted) {
  const signal = createSignal();
  return { isWanted, subscribe: signal.subscribe, turn(next) { this.isWanted = next; signal.notify(); } };
}
function createOffer(prompt = async () => {}) {
  const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { asked: 0, prompt() { this.asked += 1; return prompt(); } });
  return offer;
}
function createShop(isRunningInstalled = () => false) {
  const page = new EventTarget();
  const problems = [];
  const install = createInstallOffer({ notices: { problem: (message) => problems.push(message) }, page, isRunningInstalled });
  return { page, problems, install };
}

test('the first wanted card is the only one', () => {
  const pick = (...wanted) => cardToShow(wanted.map((isWanted, at) => ({ at, isWanted })))?.at ?? null;
  same([pick(true, true, true), pick(false, true, true), pick(false, false, true), pick(false, false, false)], [0, 1, 2, null]);
});
test('installing is offered only when the browser offers it, once, and not inside the installed app', () => {
  const wanted = (change) => isInstallWanted({ hasOffer: true, isUsed: false, isInstalled: false, ...change });
  same([wanted({}), wanted({ hasOffer: false }), wanted({ isUsed: true }), wanted({ isInstalled: true })], [true, false, false, false]);
});
test('the Home Screen advice is only for an iPhone or iPad browser', () => {
  const wanted = (isAppleTouch, isInstalled) => isHomeScreenAdviceWanted({ isAppleTouch, isInstalled });
  same([wanted(true, false), wanted(true, true), wanted(false, false)], [true, false, false]);
});
test('the main menu shows one card at a time: update, then backup, then install', () => {
  const [update, reminder, install] = [createSource(false), createSource(false), createSource(true)];
  const cards = createMenuCards([update, reminder, install].map((source, at) => ({ source, node: actionCard({ label: `${at}`, title: '', button: '' }) })));
  const shown = () => cards.nodes.map(({ hidden }, at) => (hidden ? '' : at)).join('');
  const seen = [shown()];
  reminder.turn(true); seen.push(shown());
  update.turn(true); seen.push(shown());
  reminder.turn(false); seen.push(shown());
  update.turn(false); seen.push(shown());
  install.turn(false); seen.push(shown());
  cards.destroy();
  update.turn(true); seen.push(shown());
  same(seen, ['2', '1', '0', '0', '2', '', '']);
});
test('an install offer is kept for the main menu, used once, and not shown again after a refusal', async () => {
  const { page, install, problems } = createShop();
  const offer = createOffer();
  same(install.isWanted, false);
  page.dispatchEvent(offer);
  same([install.isWanted, offer.defaultPrevented], [true, false]);
  const opening = install.accept();
  same([offer.asked, install.isWanted], [1, false]);
  await opening;
  await install.accept();
  page.dispatchEvent(createOffer());
  same([offer.asked, install.isWanted, problems], [1, false, []]);
});
test('the install card goes away once Tassel is installed, or already runs installed', () => {
  const { page, install } = createShop();
  page.dispatchEvent(createOffer());
  page.dispatchEvent(new Event('appinstalled'));
  same(install.isWanted, false);
  const inside = createShop(() => true);
  inside.page.dispatchEvent(createOffer());
  same(inside.install.isWanted, false);
  const closed = createShop();
  closed.install.destroy();
  closed.page.dispatchEvent(createOffer());
  same(closed.install.isWanted, false);
});
test('a refused install window is explained', async () => {
  const { page, install, problems } = createShop();
  page.dispatchEvent(createOffer(async () => { throw new Error('not allowed'); }));
  await install.accept();
  same([problems.length, install.isWanted], [1, false]);
});
report();
