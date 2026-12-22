import { momentOf } from '../../core/itemMotion.js';
import { updateItem } from '../../core/projectEdits.js';
import { findItem, startOf } from '../../core/timelineMath.js';
import { panelFrame } from '../controls.js';

const EDGE = 0.01;

export function itemContext({ store, player, session }) {
  const id = session.state.selectedId;
  const item = () => findItem(store.project, id)?.item;

  function bringIntoView() {
    if (!item()) return;
    const from = startOf(store.project, id);
    const last = from + item().duration - EDGE;
    if (player.time < from - EDGE || player.time > last + EDGE * 2) player.seek(Math.min(Math.max(player.time, from), last));
  }
  bringIntoView();
  const localT = () => Math.min(Math.max(player.time - startOf(store.project, id), 0), item().duration);

  return {
    id,
    item,
    lane: () => findItem(store.project, id)?.lane,
    localT,
    moment: (prop) => momentOf(store.project, item(), prop, localT()),
    seekLocal: (t) => player.seek(startOf(store.project, id) + t),
    playItem(seconds = Infinity) {
      const from = startOf(store.project, id);
      player.seek(from);
      player.play({ until: from + Math.min(seconds, item().duration) - EDGE });
    },
    playEnd(seconds) {
      const from = startOf(store.project, id);
      player.seek(from + Math.max(0, item().duration - seconds));
      player.play({ until: from + item().duration - EDGE });
    },
    change(edit, step) {
      bringIntoView();
      store.apply((project) => updateItem(project, id, edit), step);
    },
    changeProject(edit, step) {
      bringIntoView();
      store.apply(edit, step);
    },
    done: () => store.endStep(),
  };
}

export function assemblePanel(app, title, controls) {
  return {
    node: panelFrame({ title, onClose: app.session.closePanel, body: controls.map((control) => control.node) }),
    refresh: () => controls.forEach((control) => control.refresh?.()),
    destroy() {},
  };
}

export const percent = (value) => `${Math.round(value * 100)}%`;
export const signedPercent = (value) => `${value > 0.5 ? '+' : ''}${Math.round((value - 0.5) * 200)}`;
export const seconds = (value) => `${value.toFixed(1)}s`;
