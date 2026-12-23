import { keyAt, PROPERTIES, segmentAt, setSegmentEase } from './keyframes.js';

const segmentBy = (item, prop, t) => (keyAt(item, prop, t) ? segmentAt(item, prop, t) : null);

export function curveAt(item, t, firstChoice) {
  const found = [firstChoice, ...PROPERTIES].filter(Boolean).map((prop) => segmentBy(item, prop, t)).find(Boolean);
  return found?.from.ease ?? null;
}

export const withCurveAt = (item, t, ease) => PROPERTIES.reduce((result, prop) => {
  const segment = segmentBy(result, prop, t);
  return segment ? setSegmentEase(result, prop, segment.index, ease) : result;
}, item);
