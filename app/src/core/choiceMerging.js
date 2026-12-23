import { findEffect } from '../config/effects.js';

const KINDS = ['effects', 'fonts', 'overlays', 'transitions'];
const COLOUR = /^#[0-9a-f]{6}$/i;
const HIGHEST_NUMBER = 9999;
const isColour = (value) => typeof value === 'string' && COLOUR.test(value);
const listOf = (value) => (Array.isArray(value) ? value : []);
const effectOf = (saved) => ({
  type: saved.type, amount: Number.isFinite(saved.amount) ? Math.min(Math.max(saved.amount, 0), 1) : 0, onBeat: Boolean(saved.onBeat),
  ...(isColour(saved.colour) ? { colour: saved.colour } : {}),
});
const effectsOf = (look) => listOf(look?.effects).filter((effect) => findEffect(effect?.type)).map(effectOf);
const contentsOf = (look) => JSON.stringify(effectsOf(look).map(({ type, amount, onBeat, colour }) => [type, amount, onBeat, colour?.toLowerCase() ?? null]));

export const LOOK_PREFIX = 'look-';
export const numberedLook = (number, effects) => ({ id: `${LOOK_PREFIX}${number}`, number, label: `My look ${number}`, effects });
export const nextLookNumber = (looks) => 1 + Math.max(0, ...looks.map(({ number }) => number));

export function mergeLooks(current, incoming) {
  const looks = [...current];
  const newIds = new Map();
  const free = (number) => Number.isInteger(number) && number > 0 && number <= HIGHEST_NUMBER && looks.every((look) => look.number !== number);
  for (const saved of listOf(incoming)) {
    const effects = effectsOf(saved);
    if (!effects.length) continue;
    const alike = looks.filter((look) => contentsOf(look) === contentsOf(saved));
    let same = alike.find(({ id }) => id === saved.id) ?? alike[0];
    if (!same) {
      same = numberedLook(free(saved.number) ? saved.number : nextLookNumber(looks), effects);
      looks.push(same);
    }
    newIds.set(saved.id, same.id);
  }
  return { looks, newIds };
}

export function mergeFavourites(current, incoming, newIds) {
  const merged = { ...current };
  for (const kind of KINDS) {
    const ids = listOf(incoming?.[kind]).filter((id) => typeof id === 'string')
      .map((id) => (id.startsWith(LOOK_PREFIX) ? newIds.get(id) : id)).filter(Boolean);
    if (ids.length) merged[kind] = [...new Set([...(current[kind] ?? []), ...ids])];
  }
  return merged;
}
