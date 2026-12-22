function areaTo(points, u) {
  let area = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [u0, m0] = points[i - 1];
    const [u1, m1] = points[i];
    if (u <= u0) break;
    const end = Math.min(u, u1);
    const mEnd = m0 + ((m1 - m0) * (end - u0)) / (u1 - u0);
    area += ((m0 + mEnd) / 2) * (end - u0);
  }
  return area;
}

function multiplierAt(points, u) {
  if (u <= 0) return points[0][1];
  const next = points.findIndex(([x]) => x >= u);
  if (next < 0) return points[points.length - 1][1];
  if (next === 0) return points[0][1];
  const [u0, m0] = points[next - 1];
  const [u1, m1] = points[next];
  return m0 + ((m1 - m0) * (u - u0)) / (u1 - u0);
}

export function rampProgress(points, u) {
  if (!points) return u;
  const total = areaTo(points, 1);
  if (u < 0) return (u * points[0][1]) / total;
  if (u > 1) return 1 + ((u - 1) * points[points.length - 1][1]) / total;
  return areaTo(points, u) / total;
}

export const rampRate = (points, u) => (points ? multiplierAt(points, u) / areaTo(points, 1) : 1);

function sliceRamp(points, from, to) {
  if (!points) return null;
  const inside = points.filter(([u]) => u > from + 1e-6 && u < to - 1e-6);
  return [[from, multiplierAt(points, from)], ...inside, [to, multiplierAt(points, to)]]
    .map(([u, m]) => [(u - from) / (to - from), m]);
}

export function timingOfWindow(item, from, to) {
  const [u0, u1] = [from / item.duration, to / item.duration];
  const total = item.speed * item.duration;
  const [used0, used1] = [rampProgress(item.ramp, u0), rampProgress(item.ramp, u1)];
  return {
    duration: to - from,
    trimStart: item.trimStart + total * used0,
    speed: (total * (used1 - used0)) / (to - from),
    ramp: sliceRamp(item.ramp, u0, u1),
  };
}

export function footageLimits(item, footageSeconds) {
  const total = item.speed * item.duration;
  return {
    earliest: -item.trimStart / (item.speed * rampRate(item.ramp, 0)),
    latest: item.duration + (footageSeconds - item.trimStart - total) / (item.speed * rampRate(item.ramp, 1)),
  };
}
