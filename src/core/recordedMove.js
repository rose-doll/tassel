import { isAnimated, playsStraight, playStraight, replaceKeys } from './keyframes.js';

const DEGREES = 180 / Math.PI;
const STEADY = { kind: 'bezier', p: [0, 0, 1, 1] };
const SLACK = { position: 0.005, scale: 0.012, rotation: 0.9 };
const AS_SHARP = 0.98;
const SMOOTHING = 2;
const SIZE = { min: 0.02, max: 12 };

export function carriedPose(pose, from, now, frame) {
  const middle = (points, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length;
  const position = ['x', 'y'].map((axis, i) => pose.position[i] + middle(now, axis) - middle(from, axis));
  if (from.length < 2 || now.length < 2) return { ...pose, position };
  const across = ([a, b]) => [(b.x - a.x) * frame.width, (b.y - a.y) * frame.height];
  const [before, after] = [across(from), across(now)];
  const turn = (Math.atan2(after[1], after[0]) - Math.atan2(before[1], before[0])) * DEGREES;
  const size = pose.scale[0] * (Math.hypot(...after) / Math.max(Math.hypot(...before), 1));
  return { ...pose, position, scale: [Math.min(Math.max(size, SIZE.min), SIZE.max)], rotation: [pose.rotation[0] + ((turn + 540) % 360) - 180] };
}

const smoothed = (values) => values.map((v, i) => {
  const reach = Math.min(SMOOTHING, i, values.length - 1 - i);
  const around = values.slice(i - reach, i + reach + 1);
  return v.map((_, part) => around.reduce((sum, other) => sum + other[part], 0) / around.length);
});

function splitBetween(times, values, a, b, slack) {
  const offs = [];
  for (let i = a + 1; i < b; i += 1) {
    const share = (times[i] - times[a]) / (times[b] - times[a]);
    offs.push(Math.hypot(...values[i].map((v, part) => v - (values[a][part] + (values[b][part] - values[a][part]) * share))));
  }
  const worst = offs.reduce((most, off) => Math.max(most, off), 0);
  if (worst <= slack) return -1;
  const middle = (offs.length - 1) / 2;
  const nearest = offs.reduce((best, off, i) => (off >= worst * AS_SHARP && (best < 0 || Math.abs(i - middle) < Math.abs(best - middle)) ? i : best), -1);
  return a + 1 + nearest;
}

function fewest(times, values, slack) {
  const kept = new Set([0, times.length - 1]);
  const open = [[0, times.length - 1]];
  while (open.length) {
    const [a, b] = open.pop();
    const index = splitBetween(times, values, a, b, slack);
    if (index > 0) { kept.add(index); open.push([a, index], [index, b]); }
  }
  return [...kept].sort((a, b) => a - b);
}

const unwound = (values) => {
  let [turns, last] = [0, values[0]?.[0]];
  return values.map(([v]) => {
    if (v - last > 180) turns -= 360; else if (v - last < -180) turns += 360;
    last = v;
    return [v + turns];
  });
};

const starsFrom = (times, values, prop) => fewest(times, values, SLACK[prop]).map((i) => ({ t: times[i], v: values[i], ease: STEADY }));

export function applyRecording(item, samples, props, before = []) {
  const inOrder = samples.filter(({ t }, i) => i === samples.length - 1 || samples[i + 1].t > t + 1e-4);
  if (inOrder.length < 2) return item;
  const times = inOrder.map(({ t }) => t);
  return props.reduce((result, prop) => {
    const raw = inOrder.map((sample) => sample[prop]);
    const values = smoothed(prop === 'rotation' ? unwound(raw) : raw);
    const wasRepeating = before.length && isAnimated(item, prop) && !playsStraight(item, prop);
    const earlier = wasRepeating ? starsFrom(before.map(({ t }) => t), before.map((sample) => sample[prop]), prop) : [];
    return replaceKeys(result, prop, [...earlier, ...starsFrom(times, values, prop)]);
  }, playStraight(item, props));
}
