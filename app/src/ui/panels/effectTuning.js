import { EFFECT_GROUPS, findEffect } from '../../config/effects.js';
import { anyColour, iconButton, slider, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { setSpanEnd } from '../../core/effectSpans.js';
import { percent, seconds } from './panelContext.js';

const onBeatGroup = (type) => EFFECT_GROUPS.find(({ id }) => id === findEffect(type).group).onBeat;

const FIRST_PART_SECONDS = 1;

export function createEffectTuning({ effectOf, tune, remove, done, moment }) {
  const node = el('div', { className: 'tuning' });
  let controls = [];
  let shown = '';

  function partFor(type, label) {
    const setEnd = (end) => tune(type, { span: setSpanEnd(effectOf(type), end, moment().t, moment().duration) });
    const said = el('span', { className: 'part-times' });
    const ends = [el('button', { type: 'button', className: 'chip', onClick: () => setEnd('from') }, 'Start here'), el('button', { type: 'button', className: 'chip', onClick: () => setEnd('to') }, 'End here')];
    const button = el('button', { type: 'button', className: 'chip', 'aria-label': `Show ${label} for only part of the time`, onClick() {
      const { t, duration } = moment();
      const from = Math.min(t, Math.max(0, duration - FIRST_PART_SECONDS));
      tune(type, { span: effectOf(type).span ? undefined : [from, Math.min(duration, from + FIRST_PART_SECONDS)] });
      if (effectOf(type)?.span) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } }, 'Only for part');
    const row = el('div', { className: 'part-row' }, button, said, ends);
    return { node: row, refresh() {
      const span = effectOf(type)?.span;
      button.setAttribute('aria-pressed', String(Boolean(span)));
      [said, ...ends].forEach((node) => { node.hidden = !span; });
      if (span) said.textContent = `${Math.max(0, span[0]).toFixed(1)}–${seconds(Math.min(span[1], moment().duration))}`;
    } };
  }

  function controlsFor(type, hasBeats) {
    const { label, colour, edges } = findEffect(type);
    const amount = slider({ label, min: 0, max: 1, format: percent, done, read: () => effectOf(type)?.amount ?? 0, write: (v) => tune(type, { amount: v }, `effect-${type}`) });
    const swatch = colour && anyColour({ label: `${label} colour`, preset: () => false, done, read: () => effectOf(type)?.colour ?? colour, write: (v) => tune(type, { colour: v }, `effect-colour-${type}`) });
    const part = partFor(type, label);
    const line = { node: el('div', { className: 'tuning-line' }, amount.node, swatch?.node ?? null, iconButton('close', `Take off ${label}`, () => remove(type))), refresh() { amount.refresh(); swatch?.refresh(); } };
    const around = edges ? [{ node: el('p', { className: 'hint' }, 'This shows around drawings, text and cut-out pictures. A whole picture has no edge to follow.'), refresh() {} }] : [];
    if (!hasBeats || !(onBeatGroup(type) || effectOf(type).onBeat)) return [line, ...around, part];
    return [line, ...around, part, toggle({ label: `${label} hits on the beat`, read: () => effectOf(type)?.onBeat, write: (v) => tune(type, { onBeat: v }) })];
  }

  return {
    node,
    refresh(types, hasBeats) {
      const stamp = `${types.join()}|${hasBeats}`;
      if (stamp !== shown) {
        shown = stamp;
        controls = types.flatMap((type) => controlsFor(type, hasBeats));
        node.replaceChildren(...controls.map((control) => control.node));
      }
      controls.forEach((control) => control.refresh());
    },
  };
}
