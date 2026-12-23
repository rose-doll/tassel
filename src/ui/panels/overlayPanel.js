import { OVERLAY_DEFAULTS, OVERLAY_GROUPS, OVERLAY_LIST, PLAIN_OVERLAY_COLOUR, POPULAR_OVERLAYS, findOverlay } from '../../config/overlays.js';
import { popularFirst, quickOptions } from '../../core/optionSearch.js';
import { swapOverlay } from '../../core/overlayEdits.js';
import { updateItem } from '../../core/projectEdits.js';
import { beatTimes, findItem, sceneAt } from '../../core/timelineMath.js';
import { createFavouriteChoices } from '../../state/favouriteChoices.js';
import { anyColour, panelFrame, slider, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';
import { openOptionBrowser } from '../optionBrowser.js';
import { createLiveTiles } from './liveTiles.js';
import { percent } from './panelContext.js';
import { createTileRow } from './tileRow.js';

const QUICK_COUNT = 18;
const LISTED = popularFirst(OVERLAY_LIST, POPULAR_OVERLAYS);

export function createOverlayPanel(app, { addOverlay, addLayers }) {
  const { store, session, player, preferences } = app;
  const favourites = createFavouriteChoices(preferences, 'overlays');
  const live = createLiveTiles(app, [sceneAt(store.project, player.time).from ?? { item: null, localT: 0 }]);
  const item = () => {
    const found = findItem(store.project, session.state.selectedId)?.item;
    return found?.kind === 'overlay' ? found : null;
  };
  const chosen = () => findOverlay(item()?.overlay.id);
  const settings = () => item()?.overlay ?? {};
  const change = (patch, step) => store.apply((project) => updateItem(project, item().id, (it) => ({ ...it, overlay: { ...it.overlay, ...patch } })), step);
  const done = () => store.endStep();

  function choose(id) {
    favourites.used(id);
    if (!item()) { addOverlay(id); return; }
    if (settings().id !== id) store.apply((project) => updateItem(project, item().id, (it) => swapOverlay(it, findOverlay(id))));
  }
  const isOn = (id) => settings().id === id;
  const draw = ({ id, colour, blend }) => live.draw({ overlay: { id, colour, blend } });

  async function openAll() {
    await openOptionBrowser({
      title: 'Overlays', placeholder: 'Search, like snow or film', list: () => LISTED, groups: OVERLAY_GROUPS, favourites, isOn, choose, draw,
      pictures: true, remember: false, surprise: true,
    });
    showRow();
  }
  const row = createTileRow({ allLabel: 'All overlays', openAll, draw, isOn, choose });
  const showRow = () => row.show(quickOptions(LISTED, { favourites: favourites.favourites, recents: favourites.recents, current: settings().id }, QUICK_COUNT));

  const own = el('button', { type: 'button', className: 'soft-button', onClick: () => { session.closePanel(); addLayers(); } }, icon('clip'), el('span', {}, 'My photos and videos'));
  const amount = slider({ label: 'Strength', min: 0, max: 1, format: percent, done, read: () => settings().amount ?? OVERLAY_DEFAULTS.amount, write: (value) => change({ amount: value }, 'overlay-amount') });
  const speed = slider({ label: 'Speed', min: 0, max: 3, step: 0.05, format: (value) => `${value.toFixed(2)}x`, done, rest: 1, read: () => settings().speed ?? 1, write: (value) => change({ speed: value }, 'overlay-speed') });
  const colour = anyColour({ label: 'Overlay colour', preset: () => false, done, read: () => settings().colour ?? chosen()?.colour ?? PLAIN_OVERLAY_COLOUR, write: (value) => change({ colour: value }, 'overlay-colour') });
  const onBeat = toggle({ label: 'Pulse on the beat', read: () => settings().onBeat, write: (on) => change({ onBeat: on }) });
  const strength = el('div', { className: 'tuning-line' }, amount.node, colour.node);
  const tuning = el('div', { className: 'tuning' }, strength, speed.node, onBeat.node);

  function refresh() {
    row.refresh();
    const adjusting = Boolean(item());
    own.hidden = adjusting;
    tuning.hidden = !adjusting;
    if (!adjusting) return;
    colour.node.hidden = !chosen()?.colour;
    onBeat.node.hidden = !settings().onBeat && !beatTimes(store.project).length;
    [amount, speed, colour, onBeat].forEach((control) => control.refresh());
  }
  showRow();
  refresh();
  return { node: panelFrame({ title: 'Overlay', onClose: session.closePanel, body: [el('div', { className: 'stack' }, row.node, own, tuning)] }), refresh, destroy: live.destroy };
}
