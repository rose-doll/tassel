import { EFFECT_GROUPS, EFFECTS, NEUTRAL } from '../../config/effects.js';
import { createEffect } from '../../core/projectModel.js';
import { slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { signedPercent } from './panelContext.js';

const AT_REST = 0.015;
const SLIDING = new Set(EFFECT_GROUPS.filter(({ sliders }) => sliders).map(({ id }) => id));

export const isColourSlider = (effect) => SLIDING.has(effect?.group);

export function createColourSliders({ effectOf, change, done }) {
  const controls = EFFECTS.filter(isColourSlider).map(({ id, label }) => slider({
    label, min: 0, max: 1, rest: NEUTRAL, format: signedPercent, done, read: () => effectOf(id)?.amount ?? NEUTRAL,
    write: (amount) => change((it) => {
      const others = it.effects.filter((other) => other.type !== id);
      if (Math.abs(amount - NEUTRAL) < AT_REST) return { ...it, effects: others };
      return { ...it, effects: effectOf(id) ? it.effects.map((other) => (other.type === id ? { ...other, amount } : other)) : [...others, createEffect(id, amount)] };
    }, `colour-${id}`),
  }));
  return { node: el('div', { className: 'tuning' }, controls.map((control) => control.node)), refresh: () => controls.forEach((control) => control.refresh()) };
}
