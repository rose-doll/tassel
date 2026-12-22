export const isShowing = ({ span }, t) => !span || (t >= span[0] - 1e-6 && t < span[1]);

const mapSpans = (item, change) => (item.effects?.some(({ span }) => span)
  ? { ...item, effects: item.effects.map((effect) => (effect.span ? { ...effect, span: effect.span.map(change) } : effect)) } : item);
export const shiftSpans = (item, seconds) => mapSpans(item, (t) => t + seconds);
export const stretchSpans = (item, factor) => mapSpans(item, (t) => t * factor);

const LEAST = 1 / 30;
export function setSpanEnd({ span }, end, t, duration) {
  const [from, to] = [Math.max(span?.[0] ?? 0, 0), Math.min(span?.[1] ?? duration, duration)];
  const long = Math.max(to - from, LEAST);
  if (end === 'from') {
    const start = Math.min(Math.max(t, 0), duration - LEAST);
    return [start, start > to - LEAST ? Math.min(start + long, duration) : to];
  }
  const stop = Math.max(Math.min(t, duration), LEAST);
  return [stop < from + LEAST ? Math.max(stop - long, 0) : from, stop];
}
