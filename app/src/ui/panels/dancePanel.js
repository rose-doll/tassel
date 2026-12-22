import { BEAT_STEPS, DANCE_MOVES, DANCE_STRENGTH } from '../../config/danceMoves.js';
import { beatTimes } from '../../core/timelineMath.js';
import { shareTextDance } from '../../core/sharedLooks.js';
import { chips, panelFrame, slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { createMoveTiles, noMoveTile } from './moveTiles.js';
import { itemContext, percent } from './panelContext.js';

const PREVIEW_SECONDS = 4;

export function createDancePanel(app) {
  const { store, session } = app;
  const { id, item, change, done, playItem } = itemContext(app);
  const dance = () => item()?.dance;
  const adjust = (patch, step) => change((it) => ({ ...it, dance: { ...it.dance, ...patch } }), step);
  const tiles = createMoveTiles(app, item(), ({ id }) => {
    change((it) => ({ ...it, dance: { strength: DANCE_STRENGTH.start, every: 1, ...it.dance, id } }));
    playItem(PREVIEW_SECONDS);
  }, DANCE_MOVES);
  const none = noMoveTile('No dancing', () => change((it) => ({ ...it, dance: null })));
  const strength = slider({ label: 'How big', min: DANCE_STRENGTH.min, max: DANCE_STRENGTH.max, format: percent, done,
    read: () => dance()?.strength ?? DANCE_STRENGTH.start, write: (value) => adjust({ strength: value }, 'dance-strength') });
  const every = chips({ options: BEAT_STEPS, className: 'even', read: () => dance()?.every, choose(count) { adjust({ every: count }); playItem(PREVIEW_SECONDS); } });
  const tuning = el('div', { className: 'stack' }, every.node, strength.node);
  const everywhere = el('button', { type: 'button', className: 'soft-button', onClick() {
    store.apply((project) => shareTextDance(project, id));
    app.notices.say('All your text dances like this now.');
  } }, 'Use on all text');
  const hint = el('p', { className: 'hint' });

  function refresh() {
    if (!item()) return;
    tiles.refresh(dance()?.id ?? null);
    none.setAttribute('aria-pressed', String(!dance()));
    tuning.hidden = !dance();
    everywhere.hidden = item().kind !== 'text' || store.project.layers.filter(({ kind }) => kind === 'text').length < 2;
    every.refresh();
    strength.refresh();
    hint.textContent = beatTimes(store.project).length ? 'Follows the gold dots on your song, even if you slide it.'
      : 'There are no beats yet, so this keeps a steady one. Add a song and it will dance to that.';
  }
  refresh();
  return {
    node: panelFrame({ title: 'Dance to the beat', onClose: session.closePanel, body: [tuning, el('div', { className: 'move-grid' }, none, tiles.buttons), everywhere, hint] }),
    refresh, destroy: tiles.destroy,
  };
}
