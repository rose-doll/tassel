import { REPEATS } from '../config/danceMoves.js';
import { startsOver, surroundings, repeatedMoment } from './itemMotion.js';
import { keySpan, playsStraight, PROPERTIES, valueAt } from './keyframes.js';
import { startOf } from './timelineMath.js';

const STEP = 1 / 60;
const NARROW = 1e-4;

export function playedOut(project, item, until) {
  const repeat = REPEATS.find(({ id }) => id === item.repeat);
  const span = repeat && keySpan(item);
  const from = span && (repeat.every ? 0 : Math.max(0, span.to));
  if (!span || from >= until - NARROW) return [];
  const when = { ...surroundings(project), startsAt: startOf(project, item.id) };
  const alone = { ...item, link: null };
  const count = Math.ceil((until - from) / STEP);
  const times = Array.from({ length: count }, (_, i) => from + i * STEP);
  const jumps = times.flatMap((time, i) => {
    let [low, high] = [time, times[i + 1] ?? until];
    if (!startsOver(alone, low, high, when)) return [];
    while (high - low > NARROW) {
      const middle = (low + high) / 2;
      if (startsOver(alone, low, middle, when)) high = middle; else low = middle;
    }
    return [low, high];
  });
  const repeating = PROPERTIES.filter((prop) => !playsStraight(item, prop));
  return [...new Set([...times, ...jumps])].sort((a, b) => a - b).filter((t) => t < until - NARROW).map((t) => {
    const shown = Math.min(Math.max(repeatedMoment(item, t, when).t, span.from), span.to);
    return { t, ...Object.fromEntries(repeating.map((prop) => [prop, valueAt(item, prop, shown)])) };
  });
}
