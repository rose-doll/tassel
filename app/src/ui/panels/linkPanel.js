import { linkTo, unlink } from '../../core/linkEdits.js';
import { possibleLeaders } from '../../core/layerLinks.js';
import { panelFrame } from '../controls.js';
import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';
import { nameOf } from '../timelineItems.js';
import { stillOf } from './clipStill.js';
import { itemContext } from './panelContext.js';

export function createLinkPanel(app) {
  const { store, session, player } = app;
  const { id, item } = itemContext(app);
  const row = el('div', { className: 'tile-row' });
  const hint = el('p', { className: 'hint' });
  let shown = '';
  let closed = false;

  const tile = (label, picture, on, onClick) => el('button', { type: 'button', className: 'tile', 'aria-pressed': String(on), onClick }, picture, el('span', {}, label));

  async function build(leaders) {
    const stills = await Promise.all(leaders.map((layer) => stillOf(app, layer, layer.duration / 2).catch(() => el('canvas', {}))));
    if (closed || !item()) return;
    row.replaceChildren(
      tile('Nothing', el('i', { className: 'no-picture' }, icon('close')), !item().link, () => store.apply((p) => unlink(p, id, player.time))),
      ...leaders.map((layer, i) => tile(nameOf(layer, store.project.media[layer.mediaId]), stills[i], item().link?.id === layer.id, () => store.apply((p) => linkTo(p, id, layer.id, player.time)))));
  }

  function refresh() {
    if (!item()) return;
    const leaders = possibleLeaders(store.project, id);
    const leader = leaders.find((layer) => layer.id === item().link?.id);
    hint.textContent = !leaders.length ? 'Add another overlay or some text first. Then this one can follow it.'
      : leader ? 'Move, turn or resize the other one and this one moves with it. You can still animate this one too.'
        : 'Pick what to follow, like a hand that follows an arm.';
    row.hidden = !leaders.length;
    const stamp = JSON.stringify([leaders.map((layer) => [layer.id, layer.text, layer.mediaId]), item().link?.id]);
    if (stamp === shown) return;
    shown = stamp;
    build(leaders);
  }
  refresh();
  return { node: panelFrame({ title: 'Follow', onClose: session.closePanel, body: [row, hint] }), refresh, destroy() { closed = true; } };
}
