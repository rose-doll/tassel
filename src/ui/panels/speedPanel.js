import { SPEED_RAMPS } from '../../config/speedRamps.js';
import { setSpeed } from '../../core/projectEdits.js';
import { RAMP_SPEED } from '../../core/rampPoints.js';
import { beatTimes, startOf } from '../../core/timelineMath.js';
import { chips, slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { assemblePanel, itemContext } from './panelContext.js';
import { createRampEditor } from './rampEditor.js';

const SPEED_STEPS = 100;
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const note = (text) => ({ node: el('p', { className: 'hint' }, text) });

function rampPicture(points) {
  const holder = el('i', { className: 'mini-curve' });
  const d = (points ?? [[0, 1], [1, 1]])
    .map(([u, m], i) => `${i ? 'L' : 'M'}${5 + u * 42} ${32 - (m / RAMP_SPEED.max) * 38}`).join('');
  holder.innerHTML = `<svg viewBox="0 0 52 36"><path class="mini-fill" d="${d}L47 35L5 35Z"/><path d="${d}"/></svg>`;
  return holder;
}

export function createSpeedPanel(app) {
  const { id, item, change, done, lane, playItem } = itemContext(app);
  const speed = slider({
    label: 'Speed', min: -2 * SPEED_STEPS, max: 2 * SPEED_STEPS, step: 5, rest: 0, done, format: (v) => `${(2 ** (v / SPEED_STEPS)).toFixed(2)}x`,
    read: () => Math.round(Math.log2(item()?.speed ?? 1) * SPEED_STEPS),
    write: (v) => app.store.apply((p) => setSpeed(p, id, 2 ** (v / SPEED_STEPS)), 'speed'),
  });
  if (lane() === 'songs') return assemblePanel(app, 'Song speed', [speed, note('A faster song sounds higher. A slower song sounds deeper.')]);

  const ramps = chips({
    className: 'scrolling', options: SPEED_RAMPS.map((ramp) => ({ ...ramp, content: rampPicture(ramp.points) })),
    read: () => SPEED_RAMPS.find((ramp) => same(ramp.points, item()?.ramp))?.id,
    choose: (rampId) => change((it) => ({ ...it, ramp: SPEED_RAMPS.find((ramp) => ramp.id === rampId).points })),
  });
  const editor = createRampEditor({
    read: () => item()?.ramp, done, write: (ramp) => change((it) => ({ ...it, ramp }), 'ramp'), onSnap: () => app.sounds.play('snap'),
    beats() {
      const { project } = app.store;
      const start = startOf(project, id);
      return beatTimes(project).map((beat) => (beat - start) / (item()?.duration ?? 1)).filter((u) => u > 0.01 && u < 0.99);
    },
  });
  const watch = { node: el('button', { type: 'button', className: 'soft-button', onClick: () => playItem() }, 'Watch this clip') };
  return assemblePanel(app, 'Speed', [
    speed, { node: el('h3', {}, 'Velocity') }, ramps, editor,
    note('Tap the line to add a point. Up is faster, down is slower. The clip never changes length, so your cuts do not move.'), watch,
  ]);
}
