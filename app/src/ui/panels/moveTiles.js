import { MOTION_PRESETS } from '../../config/motionPresets.js';
import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';
import { stillOf } from './clipStill.js';

const LOOP_SECONDS = 1.9;
const BEAT_SECONDS = 0.6;
const WINDOW = { width: 78, height: 56 };
const GHOST_SCALE = { min: 0.45, max: 1.5 };
const STYLES = {
  position: ([x, y]) => ({ translate: `${x * WINDOW.width * 0.8}px ${y * WINDOW.height * 1.6}px` }),
  scale: ([size]) => ({ scale: `${size}` }),
  rotation: ([degrees]) => ({ rotate: `${degrees * 2}deg` }),
  opacity: ([opacity]) => ({ opacity }),
};
const GHOST_STYLES = {
  position: ([x, y]) => STYLES.position([Math.min(Math.max(x, -0.42), 0.42), y]),
  scale: ([size]) => STYLES.scale([Math.min(Math.max(size, GHOST_SCALE.min), GHOST_SCALE.max)]),
  rotation: ([degrees]) => STYLES.rotation([Math.min(Math.max(degrees, -28), 28)]),
  opacity: () => ({}),
};

function placeInLoop({ at, seconds }, loop) {
  if (!seconds) return at;
  const share = at / loop;
  return Math.min(1, Math.max(0, at < 0 ? 1 + share : share));
}

const bothWays = (points) => [...points, ...points.map((point) => ({ ...point, at: point.at + BEAT_SECONDS, v: point.v.length > 1 ? [-point.v[0], point.v[1]] : [-point.v[0]] }))];

function framesFor(prop, points, loop) {
  const frames = points.map((point) => ({
    ...STYLES[prop](point.v), easing: `cubic-bezier(${point.ease.p})`, offset: placeInLoop(point, loop),
  }));
  if (frames[0].offset > 0) frames.unshift({ ...frames[0], offset: 0, easing: 'linear' });
  if (frames.at(-1).offset < 1) frames.push({ ...frames.at(-1), offset: 1 });
  return frames;
}

function ghostsOf(tracks) {
  const count = Math.max(...Object.values(tracks).map((points) => points.length));
  return [0, 1].map((step) => {
    const ghost = el('i', { className: 'move-card ghost' });
    for (const [prop, points] of Object.entries(tracks)) {
      const outer = points.filter(({ v }) => JSON.stringify(v) !== JSON.stringify(prop === 'position' ? [0, 0] : prop === 'rotation' ? [0] : [1]));
      Object.assign(ghost.style, GHOST_STYLES[prop]((outer[step] ?? outer[0] ?? points[0]).v));
    }
    return count > 2 || step === 0 ? ghost : null;
  });
}

export const noMoveTile = (label, onClick) => el('button', { type: 'button', className: 'move-tile', onClick },
  el('span', { className: 'window', style: { width: `${WINDOW.width}px`, height: `${WINDOW.height}px` } }, icon('close')), el('span', {}, label));

export function createMoveTiles(app, item, choose, presets = MOTION_PRESETS) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animations = [];
  const beatLoop = (preset) => (preset.alternate ? BEAT_SECONDS * 2 : BEAT_SECONDS);
  const buttons = presets.map((preset) => {
    const loop = presets === MOTION_PRESETS ? LOOP_SECONDS : beatLoop(preset);
    const card = el('i', { className: 'move-card' });
    if (!calm) {
      Object.entries(preset.tracks).forEach(([prop, points]) => animations.push(
        card.animate(framesFor(prop, preset.alternate ? bothWays(points) : points, loop), { duration: loop * 1000, iterations: Infinity }),
      ));
    }
    return el('button', { type: 'button', className: 'move-tile', 'data-sound': 'choose', onClick: () => choose(preset) },
      el('span', { className: 'window', style: { width: `${WINDOW.width}px`, height: `${WINDOW.height}px` } }, ghostsOf(preset.tracks), card),
      el('span', {}, preset.label));
  });
  stillOf(app, item, 0).then((still) => {
    const picture = `url(${still.toDataURL('image/jpeg', 0.8)})`;
    buttons.forEach((button) => button.style.setProperty('--still', picture));
  }).catch((error) => console.warn('The picture for the moves could not be drawn', error));
  return {
    buttons,
    refresh: (chosenId) => presets.forEach(({ id }, i) => buttons[i].setAttribute('aria-pressed', String(id === chosenId))),
    destroy: () => animations.forEach((animation) => animation.cancel()),
  };
}
