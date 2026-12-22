import { APP } from '../../config/appConfig.js';
import { POPULAR_TRANSITIONS, TRANSITIONS } from '../../config/transitions.js';
import { popularFirst, quickOptions } from '../../core/optionSearch.js';
import { setEveryTransition, setTransition } from '../../core/projectEdits.js';
import { findItem, startOf } from '../../core/timelineMath.js';
import { loadTransitions } from '../../render/transitionCollection.js';
import { createFavouriteChoices } from '../../state/favouriteChoices.js';
import { panelFrame, slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { openOptionBrowser } from '../optionBrowser.js';
import { createLiveTiles } from './liveTiles.js';
import { seconds } from './panelContext.js';
import { createTileRow } from './tileRow.js';

const NONE = { id: 'none', label: 'Straight cut' };
const LEAD_IN = 0.35;
const QUICK_COUNT = 14;

export function createTransitionsPanel(app) {
  const { store, session, player, notices, preferences } = app;
  const id = session.state.cutAfterId;
  const clip = () => findItem(store.project, id)?.item;
  const { index } = findItem(store.project, id);
  const next = store.project.clips[index + 1];
  const longest = Math.max(0.2, Math.min(2, clip().duration, next.duration));
  const cutAt = () => startOf(store.project, id) + clip().duration;
  const favourites = createFavouriteChoices(preferences, 'transitions');
  const live = createLiveTiles(app, [{ item: clip(), localT: clip().duration }, { item: next, localT: 0 }]);
  let options = popularFirst(TRANSITIONS, POPULAR_TRANSITIONS);
  let groups = [];
  let gone = false;

  function preview() {
    const length = clip().transition?.duration ?? 0;
    player.seek(cutAt() - length / 2 - LEAD_IN);
    player.play({ until: cutAt() + length / 2 + LEAD_IN });
  }

  function choose(type) {
    const duration = Math.min(longest, clip().transition?.duration ?? APP.defaultTransitionSeconds);
    store.apply((p) => setTransition(p, id, type === NONE.id ? null : { type, duration }));
    if (type !== NONE.id) favourites.used(type);
    preview();
  }

  function useEverywhere() {
    store.apply((p) => setEveryTransition(p, clip().transition));
    notices.say(clip().transition ? 'Every cut now uses this transition.' : 'Every cut is now a straight cut.');
  }
  const everywhereButton = () => el('button', { type: 'button', className: 'soft-button', onClick: useEverywhere }, 'Use on every cut');

  const chosen = () => clip()?.transition?.type ?? NONE.id;
  const isOn = (type) => chosen() === type;
  const draw = (option) => live.draw(option.id === NONE.id ? { effects: [] } : { transition: option.id });

  async function gather() {
    const collection = await loadTransitions();
    options = popularFirst([...TRANSITIONS, ...collection.transitions], POPULAR_TRANSITIONS);
    groups = collection.groups;
  }

  async function openAll() {
    try { await gather(); } catch (error) {
      console.warn(error);
      notices.problem('The other transitions did not load. Go online once, then try again.');
    }
    if (gone) return;
    await openOptionBrowser({
      title: 'Transitions', placeholder: 'Search, like zoom or paper', list: () => [NONE, ...options], groups, favourites, isOn, choose, draw,
      pictures: true, remember: false, surprise: true, footer: everywhereButton(), skipSurprise: NONE.id,
    });
    if (!gone) showRow();
  }
  const row = createTileRow({ allLabel: 'All transitions', openAll, draw, isOn, choose });
  const showRow = () => row.show([NONE, ...quickOptions(options, { favourites: favourites.favourites, recents: favourites.recents, current: chosen() }, QUICK_COUNT)]);

  const length = slider({
    label: 'Length', min: 0.1, max: longest, step: 0.05, format: seconds,
    read: () => clip()?.transition?.duration ?? APP.defaultTransitionSeconds,
    write: (duration) => store.apply((p) => setTransition(p, id, { ...clip().transition, duration }), 'transition-length'),
    done: () => { store.endStep(); preview(); },
  });
  const refresh = () => {
    if (!clip()) return;
    row.refresh();
    length.refresh();
    length.node.hidden = !clip().transition;
  };
  showRow();
  refresh();
  gather().then(() => { if (!gone && clip()) showRow(); }).catch((error) => console.warn('Only the built-in transitions are ready', error));
  return {
    node: panelFrame({ title: 'Transitions', onClose: session.closePanel, body: [row.node, length.node, everywhereButton()] }),
    refresh, destroy() { gone = true; live.destroy(); },
  };
}
