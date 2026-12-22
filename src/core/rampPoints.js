const GAP = 0.02;
export const RAMP_SPEED = { min: 0.2, max: 5 };
export const STEADY = [[0, 1], [1, 1]];
const clamp = (v, low, high) => Math.min(Math.max(v, low), high);

export function movePoint(points, index, u, speed) {
  const last = points.length - 1;
  const fixed = index === 0 ? 0 : index === last ? 1 : clamp(u, points[index - 1][0] + GAP, points[index + 1][0] - GAP);
  return points.map((point, i) => (i === index ? [fixed, clamp(speed, RAMP_SPEED.min, RAMP_SPEED.max)] : point));
}

export function addPoint(points, u, speed) {
  if (points.some(([x]) => Math.abs(x - u) < GAP) || u <= 0 || u >= 1) return null;
  const index = points.findIndex(([x]) => x > u);
  const next = [...points];
  next.splice(index, 0, [u, clamp(speed, RAMP_SPEED.min, RAMP_SPEED.max)]);
  return { points: next, index };
}

export const removePoint = (points, index) =>
  (index > 0 && index < points.length - 1 ? points.filter((_, i) => i !== index) : points);
