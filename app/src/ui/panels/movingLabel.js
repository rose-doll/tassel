import { leavingState, letterState, lettersOf } from '../../core/letterMotion.js';
import { el } from '../elementBuilder.js';

const LOOP_SECONDS = 2.4;
const STEPS = 48;

const stateAt = (motion, index, count, t) => (motion.to ? leavingState(motion, index, count, LOOP_SECONDS - t, LOOP_SECONDS) : letterState(motion, index, t));

export function movingLabel(motion) {
  const letters = lettersOf(motion.label);
  const node = el('b', { className: 'moving-label', 'aria-hidden': 'true' });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animations = letters.map((letter, index) => {
    const span = el('i', {}, letter);
    node.append(span);
    if (calm || !(motion.from || motion.to || motion.loop)) return null;
    const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
      const { x, y, scale, rotation, alpha } = stateAt(motion, index, letters.length, (i / STEPS) * LOOP_SECONDS);
      return { translate: `${x}em ${y}em`, scale: `${scale}`, rotate: `${rotation}deg`, opacity: alpha };
    });
    return span.animate(frames, { duration: LOOP_SECONDS * 1000, iterations: Infinity });
  });
  return { node, destroy: () => animations.forEach((animation) => animation?.cancel()) };
}
