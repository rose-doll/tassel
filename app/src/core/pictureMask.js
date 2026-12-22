const GONE = 16;
const SPECK_SHARE = 2e-5;
const LEAST_SPECK = 4;
const BLEND_REACH = 2;
const BLEND = { gone: 0.35, whole: 0.92 };

const apart = (pixels, a, r, g, b) => Math.sqrt((0.3 * (pixels[a] - r) ** 2 + 0.5 * (pixels[a + 1] - g) ** 2 + 0.2 * (pixels[a + 2] - b) ** 2)) / 255;

const neighbours = (at, width, count) => {
  const column = at % width;
  return [column > 0 ? at - 1 : -1, column < width - 1 ? at + 1 : -1, at - width, at + width].filter((n) => n >= 0 && n < count);
};

function clearSpecks(mask, rim, width) {
  const most = Math.max(LEAST_SPECK, Math.round(mask.length * SPECK_SHARE));
  const visited = new Int32Array(mask.length);
  rim.forEach((start, i) => {
    if (mask[start] < GONE) return;
    const island = [start];
    visited[start] = i + 1;
    for (let n = 0; n < island.length && island.length <= most; n += 1) {
      for (const other of neighbours(island[n], width, mask.length)) {
        if (visited[other] === i + 1 || mask[other] < GONE) continue;
        visited[other] = i + 1;
        island.push(other);
      }
    }
    if (island.length <= most) island.forEach((at) => { mask[at] = 0; });
  });
}

function softenRim(mask, solid, rim, width, height, farFrom) {
  const done = new Set();
  let ring = rim;
  for (let depth = 0; depth < BLEND_REACH; depth += 1) {
    const inner = [];
    for (const at of ring) {
      if (done.has(at) || mask[at] < GONE) continue;
      done.add(at);
      const [x, y] = [at % width, Math.floor(at / width)];
      let purest = 0;
      for (let v = Math.max(0, y - BLEND_REACH); v <= Math.min(height - 1, y + BLEND_REACH); v += 1) {
        for (let u = Math.max(0, x - BLEND_REACH); u <= Math.min(width - 1, x + BLEND_REACH); u += 1) {
          if (mask[v * width + u] >= GONE) purest = Math.max(purest, farFrom(v * width + u));
        }
      }
      const own = purest ? farFrom(at) / purest : 1;
      solid[at] = Math.min(solid[at], Math.round(255 * Math.min(1, Math.max(0, (own - BLEND.gone) / (BLEND.whole - BLEND.gone)))));
      if (own < BLEND.whole) inner.push(...neighbours(at, width, mask.length).filter((other) => farFrom(other) >= farFrom(at)));
    }
    ring = inner;
  }
}

export function eraseArea({ pixels, width, height }, mask, x, y, reach) {
  const start = y * width + x;
  if (mask[start] < GONE) return null;
  const [r, g, b] = [pixels[start * 4], pixels[start * 4 + 1], pixels[start * 4 + 2]];
  const farFrom = (at) => apart(pixels, at * 4, r, g, b);
  const cleared = mask.slice();
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  const rim = [];
  let [head, tail] = [0, 1];
  queue[0] = start;
  seen[start] = 1;
  while (head < tail) {
    const at = queue[head];
    head += 1;
    cleared[at] = 0;
    const column = at % width;
    const around = [column > 0 ? at - 1 : -1, column < width - 1 ? at + 1 : -1, at - width, at + width];
    for (const other of around) {
      if (other < 0 || other >= seen.length || seen[other]) continue;
      seen[other] = 1;
      if (mask[other] < GONE) continue;
      if (farFrom(other) <= reach) { queue[tail] = other; tail += 1; } else rim.push(other);
    }
  }
  clearSpecks(cleared, rim, width);
  const next = cleared.slice();
  softenRim(cleared, next, rim, width, height, farFrom);
  return next;
}

export const solidShare = (mask) => mask.reduce((sum, v) => sum + (v > 127 ? 1 : 0), 0) / mask.length;
