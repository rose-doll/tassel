import { useTappedBeat } from '../../core/beatEdits.js';
import { PACES, createTappedBeat, tempoOf } from '../../core/tappedBeat.js';
import { panelFrame, slider, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { createBeatSnapButton } from './beatSnapButton.js';

const FURTHEST_SHIFT = 1;
const HOW = 'Play your song on another device and tap on every beat. Your first tap is the start of your edit. Only one device? Save the video with the song, then add it with My songs.';

export function createTapBeatPanel(app) {
  const { store, player, notices, session } = app;
  let taps = null;
  const tapped = () => store.project.tappedBeat ?? null;
  const save = (tappedBeat, step) => store.apply((project) => useTappedBeat(project, tappedBeat), step);
  const change = (patch, step) => save({ ...tapped(), ...patch }, step);
  const button = (label, onClick, className = 'soft-button', extra = {}) => el('button', { type: 'button', className, onClick, ...extra }, label);

  const said = el('p', { className: 'hint', role: 'status' });
  function tap(at) {
    if (!taps) return;
    taps.push(at / 1000);
    said.textContent = `${taps.length} ${taps.length === 1 ? 'beat' : 'beats'}`;
  }
  const tapButton = button('Tap on every beat', (event) => { if (!event.detail) tap(event.timeStamp); }, 'main-button lyric-tap', { 'data-sound': 'none' });
  tapButton.addEventListener('pointerdown', (event) => { if (event.isPrimary) tap(event.timeStamp); });

  function begin() {
    if (player.playing) player.pause();
    taps = [];
    refresh();
  }
  function finish() {
    const beat = createTappedBeat(taps);
    taps = null;
    if (beat) { save(beat); notices.say(store.project.songs.length ? 'Your beats are the gold dots above your clips. They are used instead of the beats of your song.' : 'Your beats are the gold dots above your clips.'); } else notices.say('No beats made. Tap the big button in time with the song.');
    refresh();
  }

  const half = button('Half as many', () => change({ pace: tapped().pace / 2 }));
  const twice = button('Twice as many', () => change({ pace: tapped().pace * 2 }));
  const shift = slider({ label: 'Move beats', min: -FURTHEST_SHIFT, max: FURTHEST_SHIFT, rest: 0, format: (value) => `${value > 0 ? '+' : ''}${value.toFixed(2)}s`, done: () => store.endStep(), read: () => tapped()?.shift ?? 0, write: (value) => change({ shift: value }, 'beat-shift') });
  const even = toggle({ label: 'Even out my taps', read: () => tapped()?.even, write: (on) => change({ even: on }) });
  const start = button('Tap a beat', begin, 'main-button');
  const again = button('Tap again', begin);
  const remove = button('Remove beats', () => save(null));
  const made = el('div', { className: 'stack' }, createBeatSnapButton(app), shift.node, el('div', { className: 'button-pair' }, half, twice), even.node, el('div', { className: 'button-pair' }, again, remove));
  const tapping = el('div', { className: 'tapping' }, tapButton, button('Finish', finish));

  function refresh() {
    const beat = tapped();
    tapping.hidden = !taps;
    start.hidden = Boolean(taps || beat);
    made.hidden = Boolean(taps) || !beat;
    if (taps) { if (!taps.length) said.textContent = 'Start your song, then tap.'; return; }
    said.textContent = beat ? `About ${Math.round(tempoOf(beat))} beats a minute. When you add the song in TikTok, start it at the beat you tapped first.` : HOW;
    if (!beat) return;
    half.disabled = beat.pace <= PACES.half;
    twice.disabled = beat.pace >= PACES.twice;
    shift.refresh();
    even.refresh();
  }
  refresh();
  return { node: panelFrame({ title: 'Tap a beat', onClose: session.closePanel, body: [said, start, made, tapping] }), refresh, destroy() { if (taps?.length) finish(); } };
}
