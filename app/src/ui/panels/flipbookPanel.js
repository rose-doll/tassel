import { FLIPBOOK } from '../../config/flipbookSettings.js';
import { holdPage, inDrawingOrder, isPlayingOn, movePage, orderPages, pageIndexAt, removePage, setPagePlay, setPageRate, showsAllPages, withPages } from '../../core/flipbook.js';
import { changeFlipbook } from '../../core/flipbookEdits.js';
import { addMedia } from '../../core/projectEdits.js';
import { chips, iconButton, panelFrame, slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { createFileBringer } from '../fileBringer.js';
import { ACCEPT, pickFiles } from '../filePicker.js';
import { itemContext } from './panelContext.js';

const LONGER = 'Drag the ends of its bar to play it for longer.';
const PLAYS_ON = 'It lasts until the overlays on top of it finish. Drag the ends of its bar to change that.';
const TABS = [{ id: 'play', label: 'Play' }, { id: 'order', label: 'Order' }];

export function createFlipbookPanel(app) {
  const { store, media, session, notices } = app;
  const { id, item, changeProject, done, localT, seekLocal } = itemContext(app);
  const bringIn = createFileBringer(app);
  let tab = TABS[0].id;
  let chosen = 0;
  let shown = '';

  const pages = () => item().pages;
  const change = (edit) => changeProject((project) => changeFlipbook(project, id, edit));

  let slid = { from: null, to: null };
  function setRate(perSecond) {
    const from = store.project === slid.to ? slid.from : store.project;
    changeProject(() => changeFlipbook(from, id, (it) => setPageRate(it, perSecond)), 'page-rate');
    slid = { from, to: store.project };
  }
  const rate = slider({
    label: 'Speed', min: FLIPBOOK.perSecond.least, max: FLIPBOOK.perSecond.most, step: 1, done, format: (v) => `${Math.round(v)} a sec`,
    read: () => (item()?.pages ? Math.round(1 / pages().seconds) : FLIPBOOK.perSecond.usual), write: setRate,
  });
  const plays = chips({ options: FLIPBOOK.plays, className: 'scrolling', read: () => item()?.pages?.play, choose: (play) => change((it) => setPagePlay(it, play)) });

  const strip = el('div', { className: 'page-strip' });
  const act = (edit, next = () => chosen) => () => {
    change((it) => edit(it, chosen));
    choosePage(Math.min(Math.max(next(), 0), pages().ids.length - 1));
  };
  function choosePage(index) {
    chosen = index;
    const { seconds } = pages();
    const first = Math.ceil(item().trimStart / seconds / pages().ids.length - 1e-6) * pages().ids.length + index;
    const t = first * seconds - item().trimStart;
    if (t < item().duration) seekLocal(t + 1e-3);
    refresh();
  }
  const earlier = iconButton('previous', 'Move this drawing earlier', act((it, n) => movePage(it, n, -1), () => chosen - 1));
  const later = iconButton('next', 'Move this drawing later', act((it, n) => movePage(it, n, 1), () => chosen + 1));
  const hold = el('button', { type: 'button', className: 'soft-button', onClick: act(holdPage) }, 'Hold longer');
  const remove = iconButton('trash', 'Remove this drawing', act(removePage));
  const add = el('button', { type: 'button', className: 'soft-button', async onClick() {
    const added = [];
    await bringIn(inDrawingOrder(await pickFiles(ACCEPT.pictures)), (details) => added.push(details), { asPage: true });
    if (!added.length || !item()) return;
    changeProject((p) => changeFlipbook(added.reduce(addMedia, p), id, (it) => withPages(it, [...it.pages.ids, ...added.map((details) => details.id)])));
    const said = added.length === 1 ? 'One drawing added at the end.' : `${added.length} drawings added at the end.`;
    notices.say(showsAllPages(item()) ? said : `${said} Drag the end of its bar to show them all.`);
  } }, 'Add drawings');
  const sort = (label, order) => el('button', { type: 'button', className: 'soft-button', onClick: () => change((it) => orderPages(it, store.project.media, order)) }, label);

  const hint = el('p', { className: 'hint' }, LONGER);
  const playTab = el('div', { className: 'stack' }, rate.node, plays.node, hint);
  const orderTab = el('div', { className: 'stack' }, strip, el('div', { className: 'page-tools' }, earlier, hold, later, remove), add,
    el('div', { className: 'button-pair' }, sort('Sort by name', 'name'), sort('Sort by date', 'date')));
  const tabs = chips({ options: TABS, className: 'tabs', read: () => tab, choose(next) { tab = next; refresh(); } });

  function drawStrip(showing) {
    const { ids } = pages();
    const stamp = ids.join();
    if (stamp !== shown) {
      shown = stamp;
      strip.replaceChildren(...ids.map((page, i) => el('button', {
        type: 'button', className: 'page', 'aria-label': `Drawing ${i + 1}`, onClick: () => choosePage(i), style: { backgroundImage: `url(${media.stripOf(page)?.url ?? ''})` },
      }, el('small', {}, i + 1))));
    }
    [...strip.children].forEach((node, i) => { node.setAttribute('aria-pressed', String(i === chosen)); node.classList.toggle('showing', i === showing); });
  }

  function refresh() {
    if (!item()?.pages) return;
    tabs.refresh();
    playTab.hidden = tab !== 'play';
    orderTab.hidden = tab !== 'order';
    rate.refresh();
    plays.refresh();
    hint.textContent = isPlayingOn(item()) ? PLAYS_ON : LONGER;
    chosen = Math.min(chosen, pages().ids.length - 1);
    earlier.disabled = chosen === 0;
    later.disabled = chosen === pages().ids.length - 1;
    remove.disabled = pages().ids.length < 2;
    if (tab === 'order') drawStrip(pageIndexAt(pages(), item().trimStart + localT()));
  }
  refresh();
  return { node: panelFrame({ title: 'Drawings', extra: tabs.node, onClose: session.closePanel, body: [playTab, orderTab] }), refresh, destroy() {} };
}
