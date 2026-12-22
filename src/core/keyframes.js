import { easeValue } from './easing.js';
import { DEFAULT_EASE } from '../config/easings.js';

export const PROPERTIES = ['position', 'scale', 'rotation', 'opacity'];
export const REST_POSE = { position: [0, 0], scale: [1], rotation: [0], opacity: [1] };
const SAME_KEY = 1 / 60;
const KEY_GAP = 1 / 30;

const keysOf = (item, prop) => item.keys?.[prop] ?? [];
const spanOf = (keys) => {
  const times = keys.flat().map((key) => key.t);
  const [from, to] = [Math.min(...times), Math.max(...times)];
  return to - from > KEY_GAP ? { from, to, length: to - from } : null;
};
const repeatingSpan = (item, apart = item.straight ?? []) =>
  spanOf(Object.entries(item.keys ?? {}).filter(([prop]) => !apart.includes(prop)).map(([, keys]) => keys));

export const keySpan = (item) => repeatingSpan(item);
export const canRepeat = (item) => Boolean(repeatingSpan(item, []));
export const withRepeat = (item, repeat) => ({ ...item, repeat, straight: repeatingSpan(item) ? item.straight : undefined });

export const playsStraight = (item, prop) => Boolean(item.repeat
  && (item.straight?.includes(prop) || !keysOf(item, prop).length) && repeatingSpan(item));

const apart = (item, props) => ({ ...item, straight: [...new Set([...(item.straight ?? []), ...props])] });
const withKeys = (item, prop, keys) => ({ ...(keys.length && playsStraight(item, prop) ? apart(item, [prop]) : item), keys: { ...item.keys, [prop]: keys } });

export function playStraight(item, props) {
  if (!item.repeat) return item;
  const next = apart(item, props);
  const [before, after] = [repeatingSpan(item), repeatingSpan(next)];
  if (!after) return { ...item, repeat: null, straight: undefined };
  const resting = PROPERTIES.find((prop) => keysOf(item, prop).length && !next.straight.includes(prop));
  return [before.from, before.to].filter((t) => t < after.from - SAME_KEY || t > after.to + SAME_KEY)
    .reduce((result, t) => putKey(result, resting, t, valueAt(item, resting, t)), next);
}
const madeHers = (item, prop) =>
  (item.move?.props.includes(prop) ? { ...item, move: { ...item.move, props: item.move.props.filter((p) => p !== prop) } } : item);
const byTime = (a, b) => a.t - b.t;

export const isAnimated = (item, prop) => keysOf(item, prop).length > 0;
export const visibleKeys = (item, prop) =>
  keysOf(item, prop).filter((k) => k.t >= -SAME_KEY && k.t <= item.duration + SAME_KEY);
export const keyAt = (item, prop, t) => keysOf(item, prop).find((k) => Math.abs(k.t - t) <= SAME_KEY) ?? null;

export function valueAt(item, prop, t) {
  const keys = keysOf(item, prop);
  if (!keys.length) return item.pose[prop];
  if (t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v;
  const next = keys.findIndex((k) => k.t > t);
  const from = keys[next - 1];
  const to = keys[next];
  const eased = easeValue(from.ease, (t - from.t) / (to.t - from.t));
  return from.v.map((v, i) => v + (to.v[i] - v) * eased);
}

export const poseAt = (item, t) =>
  Object.fromEntries(PROPERTIES.map((prop) => [prop, valueAt(item, prop, t)]));

function putKey(item, prop, t, v) {
  const existing = keyAt(item, prop, t);
  const keys = existing
    ? keysOf(item, prop).map((k) => (k === existing ? { ...k, v } : k))
    : [...keysOf(item, prop), { t, v, ease: DEFAULT_EASE }].sort(byTime);
  return withKeys(madeHers(item, prop), prop, keys);
}

export const setValue = (item, prop, t, v) =>
  isAnimated(item, prop) ? putKey(item, prop, t, v) : { ...item, pose: { ...item.pose, [prop]: v } };

export function toggleKey(item, prop, t, shown = t) {
  const existing = keyAt(item, prop, t);
  if (!existing) return keyAt(item, prop, shown) ? item : putKey(item, prop, shown, valueAt(item, prop, shown));
  const keys = keysOf(item, prop).filter((k) => k !== existing);
  const next = withKeys(madeHers(item, prop), prop, keys);
  return keys.length ? next : { ...next, pose: { ...next.pose, [prop]: existing.v } };
}

export function moveKeysAt(item, from, wanted) {
  const at = (key) => Math.abs(key.t - from) <= SAME_KEY / 2;
  const props = PROPERTIES.filter((prop) => keysOf(item, prop).some(at));
  const others = props.flatMap((prop) => keysOf(item, prop).filter((key) => !at(key)).map((key) => key.t));
  const low = Math.max(0, ...others.filter((t) => t < from).map((t) => t + KEY_GAP));
  const high = Math.min(item.duration, ...others.filter((t) => t > from).map((t) => t - KEY_GAP));
  if (!props.length || low > high) return { item, t: from };
  const t = Math.min(Math.max(wanted, low), high);
  return {
    t,
    item: props.reduce((result, prop) => withKeys(madeHers(result, prop), prop,
      keysOf(result, prop).map((key) => (at(key) ? { ...key, t } : key))), item),
  };
}

const near = (a, b) => Math.abs(a - b) <= SAME_KEY;
export const hasKeyAt = (item, t) => PROPERTIES.some((prop) => keyAt(item, prop, t));

export const removeKeysAt = (item, t) => PROPERTIES.reduce((result, prop) => (keyAt(result, prop, t) ? toggleKey(result, prop, t) : result), item);

export function toggleKeysAt(item, t, shown = () => t) {
  if (hasKeyAt(item, t)) return removeKeysAt(item, t);
  const here = PROPERTIES.filter((prop) => near(shown(prop), t));
  return (here.length ? here : PROPERTIES).reduce((result, prop) => toggleKey(result, prop, t, shown(prop)), item);
}

export function copyKeys(item, t = null) {
  const picked = PROPERTIES.map((prop) => [prop, keysOf(item, prop).filter((key) => t === null || near(key.t, t))]).filter(([, keys]) => keys.length);
  if (!picked.length) return null;
  const first = Math.min(...picked.flatMap(([, keys]) => keys.map((key) => key.t)));
  return Object.fromEntries(picked.map(([prop, keys]) => [prop, keys.map((key) => ({ ...key, t: key.t - first }))]));
}

export const pasteKeys = (item, copied, from) => Object.entries(copied).reduce((result, [prop, keys]) => {
  const added = keys.map((key) => ({ ...key, t: key.t + from(prop) })).filter((key) => key.t <= item.duration + SAME_KEY);
  const kept = keysOf(result, prop).filter((key) => !added.some((other) => near(other.t, key.t)));
  return withKeys(madeHers(result, prop), prop, [...kept, ...added].sort(byTime));
}, item);

export const settledValue = (item, prop, t) => (item.move?.props.includes(prop) ? item.pose[prop] : valueAt(item, prop, t));

export function longestRest(item, prop) {
  const keys = keysOf(item, prop);
  if (!keys.length) return item.pose[prop];
  const inside = (t) => Math.min(Math.max(t, 0), item.duration);
  const rests = [
    { v: keys[0].v, seconds: inside(keys[0].t) },
    ...keys.slice(1).flatMap((key, i) => (key.v.join() === keys[i].v.join() ? [{ v: key.v, seconds: inside(key.t) - inside(keys[i].t) }] : [])),
    { v: keys[keys.length - 1].v, seconds: item.duration - inside(keys[keys.length - 1].t) },
  ];
  const best = rests.reduce((a, b) => (b.seconds > a.seconds ? b : a));
  return best.seconds > SAME_KEY ? best.v : null;
}

export function segmentAt(item, prop, t) {
  const keys = keysOf(item, prop);
  if (keys.length < 2) return null;
  let index = keys.findIndex((k, i) => i < keys.length - 1 && t >= k.t - SAME_KEY && t < keys[i + 1].t - SAME_KEY);
  if (index < 0 && Math.abs(t - keys[keys.length - 1].t) <= SAME_KEY) index = keys.length - 2;
  return index < 0 ? null : { index, from: keys[index], to: keys[index + 1] };
}

export const setSegmentEase = (item, prop, index, ease) =>
  withKeys(madeHers(item, prop), prop, keysOf(item, prop).map((k, i) => (i === index ? { ...k, ease } : k)));

export const setEveryEase = (item, prop, ease) =>
  withKeys(madeHers(item, prop), prop, keysOf(item, prop).map((k) => ({ ...k, ease })));

const mapTimes = (item, fn) => ({
  ...item,
  keys: Object.fromEntries(
    Object.entries(item.keys ?? {}).map(([prop, keys]) => [prop, keys.map((k) => ({ ...k, t: fn(k.t) }))]),
  ),
});

export const mapValues = (item, prop, fn) => ({
  ...item,
  pose: { ...item.pose, [prop]: fn(item.pose[prop]) },
  keys: isAnimated(item, prop) ? { ...item.keys, [prop]: keysOf(item, prop).map((k) => ({ ...k, v: fn(k.v) })) } : item.keys,
});

export const shiftKeys = (item, seconds) => mapTimes(item, (t) => t + seconds);
export const stretchKeys = (item, factor) => mapTimes(item, (t) => t * factor);
export const clearKeys = (item) => ({ ...item, keys: {}, move: null, repeat: null, straight: undefined });

export const replaceKeys = (item, prop, keys) => withKeys(madeHers(item, prop), prop,
  [...keysOf(item, prop).filter(({ t }) => t < keys[0].t - KEY_GAP || t > keys.at(-1).t + KEY_GAP), ...keys].sort(byTime));

const withoutMove = (item) => (item.move ? {
  ...item, move: null, keys: Object.fromEntries(Object.entries(item.keys).filter(([prop]) => !item.move.props.includes(prop))),
} : item);

export const COMBINE = {
  position: (base, v) => [base[0] + v[0], base[1] + v[1]],
  rotation: (base, v) => [base[0] + v[0]],
  scale: (base, v) => [base[0] * v[0]],
  opacity: (base, v) => [base[0] * v[0]],
};

export const moveCoversHers = (item, preset) =>
  Object.keys(preset.tracks).some((prop) => isAnimated(item, prop) && !item.move?.props.includes(prop));

export function applyMotionPreset(item, preset) {
  const moved = Object.entries(preset.tracks).reduce((result, [prop, points]) => {
    const base = item.pose[prop];
    const keys = points.map((point) => {
      const raw = point.seconds ? (point.at < 0 ? item.duration + point.at : point.at) : point.at * item.duration;
      return { t: Math.min(Math.max(raw, 0), item.duration), v: COMBINE[prop](base, point.v), ease: point.ease };
    }).sort(byTime);
    return withKeys(result, prop, keys.filter((k, i) => i === 0 || k.t - keys[i - 1].t > 1e-4));
  }, withoutMove(item));
  const swapped = item.move && !item.move.props.some((prop) => item.straight?.includes(prop));
  return { ...moved, ...(swapped && { straight: item.straight }), move: { id: preset.id, props: Object.keys(preset.tracks) } };
}
