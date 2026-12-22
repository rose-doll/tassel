import { easeValue } from './easing.js';
import { DEFAULT_EASE } from '../config/easings.js';

const splitter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

const JOINED_SCRIPT = /[\u0590-\u08ff\u0900-\u0dff\ufb1d-\ufdff\ufe70-\ufefc]/;

export const lettersOf = (text) => (JOINED_SCRIPT.test(text) ? [text] : splitter ? Array.from(splitter.segment(text), (part) => part.segment) : [...text]);

const REST = { x: 0, y: 0, scale: 1, rotation: 0, alpha: 1 };

export function letterState(motion, index, t) {
  if (motion?.loop) {
    const { y = 0, rotation = 0, speed, spread } = motion.loop;
    const phase = t * speed + index * spread;
    return { ...REST, y: Math.sin(phase) * y, rotation: Math.sin(phase * 1.3 + 1) * rotation };
  }
  if (!motion?.from) return REST;
  const u = Math.min(Math.max((t - index * motion.stagger) / motion.length, 0), 1);
  const eased = easeValue(motion.ease ? { kind: motion.ease } : DEFAULT_EASE, u);
  const state = { ...REST };
  for (const [name, start] of Object.entries(motion.from)) state[name] = start + (REST[name] - start) * eased;
  state.alpha = motion.from.alpha === undefined ? 1 : Math.min(1, u * 2.5);
  return state;
}

const LONGEST_EXIT = 0.5;

export const exitSeconds = (exit, letters, duration) =>
  (exit?.to ? Math.min((letters - 1) * exit.stagger + exit.length, duration * LONGEST_EXIT) : 0);

export function leavingState(exit, index, letters, left, duration) {
  const seconds = exitSeconds(exit, letters, duration);
  if (!seconds || left >= seconds) return REST;
  const squeeze = seconds / ((letters - 1) * exit.stagger + exit.length);
  const turn = exit.backwards ? letters - 1 - index : index;
  const u = Math.min(Math.max((seconds - left - turn * exit.stagger * squeeze) / (exit.length * squeeze), 0), 1);
  const gone = u * u;
  return Object.fromEntries(Object.entries(REST).map(([name, rest]) => [name, rest + ((exit.to[name] ?? rest) - rest) * gone]));
}

export const together = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, rotation: a.rotation + b.rotation, scale: a.scale * b.scale, alpha: a.alpha * b.alpha });

export const isMoving = (motion, letters, t) =>
  Boolean(motion?.loop) || Boolean(motion?.from && t <= letters * motion.stagger + motion.length + 0.05);
