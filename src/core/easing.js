const axis = (a, b, s) => {
  const r = 1 - s;
  return 3 * r * r * s * a + 3 * r * s * s * b + s * s * s;
};

function bezierValue([x1, y1, x2, y2], u) {
  let low = 0;
  let high = 1;
  let s = u;
  for (let i = 0; i < 24; i += 1) {
    const x = axis(x1, x2, s);
    if (Math.abs(x - u) < 1e-5) break;
    if (x < u) low = s; else high = s;
    s = (low + high) / 2;
  }
  return axis(y1, y2, s);
}

function bounceValue(u) {
  const n = 7.5625;
  const d = 2.75;
  if (u < 1 / d) return n * u * u;
  if (u < 2 / d) return n * (u - 1.5 / d) ** 2 + 0.75;
  if (u < 2.5 / d) return n * (u - 2.25 / d) ** 2 + 0.9375;
  return n * (u - 2.625 / d) ** 2 + 0.984375;
}

const elasticValue = (u) => 2 ** (-9 * u) * Math.sin((u * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;

export function easeValue(ease, u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  switch (ease?.kind) {
    case 'bezier': return bezierValue(ease.p, u);
    case 'bounce': return bounceValue(u);
    case 'elastic': return elasticValue(u);
    case 'hold': return 0;
    default: return u;
  }
}
