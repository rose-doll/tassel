const LEAST_TAPS = 2;
const LEAST_GAP = 0.15;
const WHOLE_TEMPO = { least: 0.15, most: 0.75 };

export const PACES = { half: 0.5, usual: 1, twice: 2 };
const withoutDoubles = (taps) => taps.reduce((kept, t) => (kept.length && t - kept.at(-1) < LEAST_GAP ? kept : [...kept, t]), []);
export function createTappedBeat(tapped) {
  const taps = withoutDoubles(tapped);
  return taps.length < LEAST_TAPS ? null : { taps: taps.map((t) => t - taps[0]), even: true, shift: 0, pace: PACES.usual, quietSongs: [] };
}

function numbered(taps) {
  const gaps = taps.slice(1).map((t, i) => t - taps[i]);
  const usual = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
  let n = 0;
  return taps.map((t, i) => {
    if (i) n += Math.max(1, Math.round(gaps[i - 1] / usual));
    return { n, t };
  });
}

function bestLine(points) {
  const mean = (read) => points.reduce((sum, point) => sum + read(point), 0) / points.length;
  const [middleN, middleT] = [mean(({ n }) => n), mean(({ t }) => t)];
  const spread = points.reduce((sum, { n }) => sum + (n - middleN) ** 2, 0);
  const gap = points.reduce((sum, { n, t }) => sum + (n - middleN) * (t - middleT), 0) / spread;
  const miss = Math.sqrt(points.reduce((sum, { n, t }) => sum + (t - middleT - (n - middleN) * gap) ** 2, 0) / Math.max(1, points.length - 2));
  return { gap, unsure: miss / Math.sqrt(spread) };
}

export function steadyGap(taps) {
  const { gap, unsure } = bestLine(numbered(taps));
  const tempo = 60 / gap;
  const whole = Math.max(1, Math.round(tempo));
  const doubt = Math.min(Math.max((2 * unsure * tempo) / gap, WHOLE_TEMPO.least), WHOLE_TEMPO.most);
  return Math.abs(tempo - whole) <= doubt ? 60 / whole : gap;
}

export const tempoOf = ({ taps, pace }) => (60 / steadyGap(taps)) * pace;

function evenTimes({ taps, shift, pace }, length) {
  const gap = steadyGap(taps) / pace;
  const start = Math.ceil(-shift / gap - 1e-6);
  const count = Math.max(0, Math.floor((length - shift) / gap + 1e-6) - start + 1);
  return Array.from({ length: count }, (_, i) => Math.max(0, shift + (start + i) * gap));
}

function tappedTimes({ taps, shift, pace }) {
  const paced = pace < 1 ? taps.filter((_, i) => i % 2 === 0)
    : pace > 1 ? taps.flatMap((t, i) => (i + 1 < taps.length ? [t, (t + taps[i + 1]) / 2] : [t])) : taps;
  return paced.map((t) => t + shift).filter((t) => t >= 0);
}

const lastWorkedOut = new WeakMap();

export function timesOfTappedBeat(tapped, length) {
  if (!tapped) return [];
  const last = lastWorkedOut.get(tapped);
  if (last?.length === length) return last.times;
  const reach = Math.max(length, tapped.taps.at(-1) + tapped.shift);
  const times = tapped.even ? evenTimes(tapped, reach) : tappedTimes(tapped);
  lastWorkedOut.set(tapped, { length, times });
  return times;
}
