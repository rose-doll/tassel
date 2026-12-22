import { EFFECTS, EFFECT_GROUPS, POPULAR_EFFECTS, SHARED_EFFECTS, findEffect } from '../../config/effects.js';
import { popularFirst, quickOptions } from '../../core/optionSearch.js';
import { createEffect } from '../../core/projectModel.js';
import { shareEffects } from '../../core/sharedLooks.js';
import { beatTimes } from '../../core/timelineMath.js';
import { createFavouriteChoices } from '../../state/favouriteChoices.js';
import { createSavedLooks } from '../../state/savedLooks.js';
import { askBeforeLosing } from '../choiceDialog.js';
import { chips, panelFrame, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { openOptionBrowser } from '../optionBrowser.js';
import { createColourSliders, isColourSlider } from './colourSliders.js';
import { createEffectTuning } from './effectTuning.js';
import { createLiveTiles } from './liveTiles.js';
import { itemContext } from './panelContext.js';
import { createTileRow } from './tileRow.js';

const QUICK_COUNT = 14;
const TABS = [{ id: 'effects', label: 'Pick' }, { id: 'colour', label: 'Colour' }];
const LISTED = popularFirst(EFFECTS.filter((effect) => !isColourSlider(effect) && !effect.picked), POPULAR_EFFECTS);
const GROUPS = [{ id: 'mine', label: 'My looks', empty: 'Tap "Save this look" under your effects to add one here.' }, ...EFFECT_GROUPS.filter(({ sliders }) => !sliders)];
const NONE = { id: 'none', label: 'None' };

export function createEffectsPanel(app) {
  const { store, session, notices, preferences } = app;
  const { id: itemId, item, change, done, lane, localT } = itemContext(app);
  const favourites = createFavouriteChoices(preferences, 'effects');
  const looks = createSavedLooks(preferences);
  const live = createLiveTiles(app, [{ item: item(), localT: localT() }]);
  let tab = TABS[0].id;

  const effectOf = (type) => item()?.effects.find((effect) => effect.type === type);
  const isListed = ({ type }) => LISTED.includes(findEffect(type));
  const inUse = () => item().effects.filter(isListed).map(({ type }) => type);
  const tune = (type, patch, step) => change((it) => ({ ...it, effects: it.effects.map((effect) => (effect.type === type ? { ...effect, ...patch } : effect)) }), step);
  const remove = (type) => change((it) => ({ ...it, effects: it.effects.filter((effect) => effect.type !== type) }));

  function wear(look) {
    const kept = (it) => it.effects.filter((effect) => !isListed(effect) && !isColourSlider(findEffect(effect.type)));
    change((it) => ({ ...it, effects: [...kept(it), ...look.effects.map(({ type, amount, colour, onBeat }) => ({ ...createEffect(type, amount, colour), onBeat }))] }));
  }

  function choose(id) {
    if (id === NONE.id) { change((it) => ({ ...it, effects: it.effects.filter((effect) => !isListed(effect)) })); return; }
    const look = looks.find(id);
    if (look) { wear(look); return; }
    if (effectOf(id)) { remove(id); return; }
    const { amount, colour } = findEffect(id);
    favourites.used(id);
    change((it) => ({ ...it, effects: [...it.effects, createEffect(id, amount, colour)] }));
  }

  const isOn = (id) => (id === NONE.id ? !inUse().length : Boolean(effectOf(id)));
  const draw = (option) => live.draw({ effects: option.id === NONE.id ? [] : option.effects ?? [{ type: option.id, amount: option.amount, colour: option.colour }] });
  const list = () => [...looks.list().map((look) => ({ ...look, group: 'mine', own: true })), ...LISTED];

  async function openAll() {
    await openOptionBrowser({
      title: 'Effects', placeholder: 'Search, like film or sparkle', list, groups: GROUPS, favourites, isOn, choose, draw, pictures: true, remember: false,
      async remove({ id, label }) {
        if (!(await askBeforeLosing({ title: `Delete "${label}"?`, detail: 'Clips that already use it will not change.', keep: 'Keep it', lose: 'Delete look' }))) return;
        favourites.forget(id);
        looks.remove(id);
      },
    });
    showRow();
  }
  const row = createTileRow({ allLabel: 'All effects', openAll, draw, isOn, choose });
  function showRow() {
    const mine = looks.list().filter(({ id }) => favourites.favourites.includes(id));
    row.show([NONE, ...mine, ...quickOptions(LISTED, { favourites: [...inUse(), ...favourites.favourites], recents: favourites.recents }, QUICK_COUNT)]);
  }

  const tuning = createEffectTuning({ effectOf, tune, remove, done, moment: () => ({ t: localT(), duration: item().duration }) });
  const blur = toggle({ label: 'Motion blur', read: () => item()?.motionBlur > 0, write: (on) => change((it) => ({ ...it, motionBlur: on ? 1 : 0 })) });
  const colours = createColourSliders({ effectOf, change, done });
  const keepLook = el('button', { type: 'button', className: 'soft-button', onClick() {
    const { label } = looks.add(item().effects.filter((effect) => isListed(effect) || isColourSlider(findEffect(effect.type))));
    notices.say(`Saved as "${label}". Find it in All effects, under My looks.`);
  } }, 'Save this look');
  const everywhere = el('button', { type: 'button', className: 'soft-button', onClick() {
    store.apply((p) => shareEffects(p, itemId, SHARED_EFFECTS));
    notices.say('These looks and colours are now on every clip. Hits were not copied.');
  } }, 'Use on every clip');
  const shared = el('div', { className: 'button-pair' }, keepLook, everywhere);
  const effectsTab = el('div', { className: 'stack' }, row.node, tuning.node, blur.node);
  const tabs = chips({ options: TABS, className: 'tabs', read: () => tab, choose(id) { tab = id; refresh(); } });

  function refresh() {
    if (!item()) return;
    tabs.refresh();
    effectsTab.hidden = tab !== 'effects';
    colours.node.hidden = tab !== 'colour';
    row.refresh();
    tuning.refresh(inUse(), beatTimes(store.project).length > 0);
    blur.refresh();
    colours.refresh();
    const styled = item().effects.some((effect) => isListed(effect) || isColourSlider(findEffect(effect.type)));
    keepLook.hidden = !styled;
    everywhere.hidden = lane() !== 'clips' || store.project.clips.length < 2;
    shared.hidden = keepLook.hidden && everywhere.hidden;
  }
  showRow();
  refresh();
  return {
    node: panelFrame({ title: 'Effects', extra: tabs.node, onClose: session.closePanel, body: [effectsTab, colours.node, shared] }),
    refresh, destroy: live.destroy,
  };
}
