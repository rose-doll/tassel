import { APP } from '../../config/appConfig.js';
import { everyOtherBeat, hasBeatAt, setBeats, tapBeats, toggleBeat, twiceTheBeats } from '../../core/beatEdits.js';
import { snapCutsToBeats } from '../../core/projectEdits.js';
import { beatTimes, mainEnd } from '../../core/timelineMath.js';
import { panelFrame, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { itemContext } from './panelContext.js';

const FEWEST_TAPS = 2;

export function createBeatPanel(app) {
  const { store, player, notices, session } = app;
  const { item, localT, change, seekLocal } = itemContext(app);
  let taps = null;
  const beats = () => store.project.media[item().mediaId]?.beats ?? [];
  const edit = (fn) => store.apply((project) => fn(project, item()));
  const button = (label, onClick, className = 'soft-button', extra = {}) => el('button', { type: 'button', className, onClick, ...extra }, label);

  const count = el('p', { className: 'hint' });
  const snap = button('Put cuts on the beat', () => {
    if (!mainEnd(store.project)) { notices.problem('Add some clips first, then put their cuts on the beat.'); return; }
    if (!beatTimes(store.project).length) { notices.problem('This song has no beats yet. Tap along to make some.'); return; }
    const next = snapCutsToBeats(store.project);
    if (next === store.project) { notices.say('Every cut near a beat is already on it.'); return; }
    store.apply(() => next);
    notices.say('Cuts near a beat now land on it. Undo puts them back.');
  }, 'main-button');

  function begin() {
    if (localT() > item().duration - 0.5) seekLocal(0);
    taps = [];
    player.play();
    refresh();
  }
  function finish() {
    const tapped = taps;
    taps = null;
    if (player.playing) player.pause();
    if (tapped.length < FEWEST_TAPS) notices.say('No beats changed. Tap the big button in time with the song.');
    else {
      edit((project, song) => tapBeats(project, song, tapped));
      notices.say(`${tapped.length} beats set by you.`);
    }
    refresh();
  }
  const tapButton = button('Tap on every beat', () => {
    if (!taps) return;
    taps.push(Math.max(0, player.time - APP.tapDelaySeconds));
    count.textContent = `${taps.length} ${taps.length === 1 ? 'beat' : 'beats'}`;
  }, 'main-button lyric-tap', { 'data-sound': 'none' });

  const here = button('', () => edit((project, song) => toggleBeat(project, song, player.time)));
  const fewer = button('Half as many', () => edit(everyOtherBeat));
  const more = button('Twice as many', () => edit(twiceTheBeats));
  const again = button('Find beats again', async () => {
    const { mediaId } = item();
    try {
      const found = await app.media.findBeats(mediaId);
      if (item()) edit((project, song) => setBeats(project, song, found));
      notices.say(found.length ? 'These are the beats Tassel hears.' : 'No clear beat found. Tap along to make your own.');
    } catch (error) {
      console.error(error);
      notices.problem('This song could not be read again. Your beats are unchanged.');
    }
  });
  const used = toggle({ label: 'Follow these beats', read: () => item()?.followed, write: (followed) => change((it) => ({ ...it, followed })) });

  const resting = el('div', { className: 'stack' }, snap, button('Play and tap along', begin),
    el('div', { className: 'button-pair' }, here, again), el('div', { className: 'button-pair' }, fewer, more), used.node);
  const tapping = el('div', { className: 'tapping' }, tapButton, button('Finish', finish));

  function refresh() {
    if (!item()) return;
    if (taps && !player.playing) { finish(); return; }
    resting.hidden = Boolean(taps);
    tapping.hidden = !taps;
    if (taps) return;
    const total = beats().length;
    count.textContent = total ? `${total} beats, shown as gold dots on the song.` : 'No beats yet. Tap along to make your own.';
    here.textContent = hasBeatAt(store.project, item(), player.time) ? 'Remove beat here' : 'Add beat here';
    fewer.disabled = total < 2;
    more.disabled = total < 2;
    used.refresh();
  }
  refresh();
  return {
    node: panelFrame({ title: 'Beat', onClose: session.closePanel, body: [count, resting, tapping] }),
    refresh,
    destroy() { if (taps && item()) finish(); },
  };
}
