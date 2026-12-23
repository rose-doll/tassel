import { CUTTING_EFFECTS, FILTER_FAMILIES, FILTER_LIST, FILTER_TYPES, POPULAR_FILTERS, findEffect } from '../../config/effects.js';
import { placeFilters } from '../../core/filterPlacing.js';
import { popularFirst, quickOptions } from '../../core/optionSearch.js';
import { createEffect } from '../../core/projectModel.js';
import { shareEffects } from '../../core/sharedLooks.js';
import { beatTimes } from '../../core/timelineMath.js';
import { createFavouriteChoices } from '../../state/favouriteChoices.js';
import { panelFrame } from '../controls.js';
import { el } from '../elementBuilder.js';
import { openOptionBrowser } from '../optionBrowser.js';
import { createEffectTuning } from './effectTuning.js';
import { createItemEffects } from './itemEffects.js';
import { createLiveTiles } from './liveTiles.js';
import { itemContext } from './panelContext.js';
import { createTileRow } from './tileRow.js';

const QUICK_COUNT = 18;
const NONE = { id: 'none', label: 'None' };
const LISTED = popularFirst(FILTER_LIST, POPULAR_FILTERS);
const isFilter = ({ type }) => FILTER_TYPES.has(type);
const placed = (effects, chosen) => placeFilters(effects, chosen, { filters: FILTER_TYPES, cutouts: CUTTING_EFFECTS });

export function createFiltersPanel(app) {
  const { store, session, notices, preferences } = app;
  const { id: itemId, item, change, done, lane, localT } = itemContext(app);
  const favourites = createFavouriteChoices(preferences, 'effects');
  const live = createLiveTiles(app, [{ item: item(), localT: localT() }]);

  const { effectOf, replaceAll, tune, remove } = createItemEffects({ item, change });
  const inUse = () => item().effects.filter(isFilter).map(({ type }) => type);

  function choose(id) {
    if (effectOf(id)) { remove(id); return; }
    if (id === NONE.id) { replaceAll((effects) => placed(effects, [])); return; }
    const { amount, colour } = findEffect(id);
    favourites.used(id);
    replaceAll((effects) => placed(effects, [createEffect(id, amount, colour)]));
  }

  const isOn = (id) => (id === NONE.id ? !inUse().length : Boolean(effectOf(id)));
  const draw = (option) => live.draw({ effects: option.id === NONE.id ? [] : [{ type: option.id, amount: option.amount, colour: option.colour }] });

  async function openAll() {
    await openOptionBrowser({
      title: 'Filters', placeholder: 'Search, like warm or film', list: () => [NONE, ...LISTED], groups: FILTER_FAMILIES, favourites, isOn, choose, draw,
      pictures: true, remember: false, surprise: true, skipSurprise: NONE.id,
    });
    if (item()) showRow();
  }
  const row = createTileRow({ allLabel: 'All filters', openAll, draw, isOn, choose });
  const showRow = () => row.show([NONE, ...quickOptions(LISTED, { favourites: [...inUse(), ...favourites.favourites], recents: favourites.recents }, QUICK_COUNT)]);

  const tuning = createEffectTuning({ effectOf, tune, remove, done, moment: () => ({ t: localT(), duration: item().duration }) });
  const everywhere = el('button', { type: 'button', className: 'soft-button', onClick() {
    store.apply((p) => shareEffects(p, itemId, FILTER_TYPES, placed));
    notices.say(inUse().length ? 'This filter is now on every clip.' : 'Filters are now off every clip.');
  } }, 'Use on every clip');

  function refresh() {
    if (!item()) return;
    row.refresh();
    tuning.refresh(inUse(), beatTimes(store.project).length > 0);
    everywhere.hidden = lane() !== 'clips' || store.project.clips.length < 2;
  }
  showRow();
  refresh();
  return {
    node: panelFrame({ title: 'Filters', onClose: session.closePanel, body: [row.node, tuning.node, everywhere] }),
    refresh, destroy: live.destroy,
  };
}
