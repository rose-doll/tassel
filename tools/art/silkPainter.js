export const SILK = { width: 240, height: 1000 };
const THREADS = 1700;
const LONGEST = 915;
const COLOURS = [[186, 118, 28], [222, 152, 42], [244, 180, 62], [255, 204, 92], [230, 162, 50]];

function randomSource(seed) {
  let state = seed;
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
}

const mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
const css = (rgb, alpha = 1) => `rgb(${rgb.map((n) => Math.round(Math.min(255, Math.max(0, n)))).join(' ')} / ${alpha})`;

const spread = (v) => 25 + 27 * Math.sin(Math.min(1, v * 1.9) * Math.PI * 0.5) - 6 * Math.sin(v * Math.PI) + 9 * v ** 3;
const flow = (v) => 11 * Math.sin(v * 6.2 - 0.4) * v;

export function paintSilk(canvas) {
  const scale = canvas.width / SILK.width;
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.lineCap = 'round';
  const random = randomSource(7);
  const threads = Array.from({ length: THREADS }, (_, i) => {
    const depth = i / THREADS;
    const side = (random() + random()) - 1;
    const across = Math.sin(side * Math.PI * 0.5);
    return { across, front: depth, lock: Math.sin(across * 9 + 1.3) * 0.5 + Math.sin(across * 23) * 0.35, end: LONGEST + 44 * (1 - across * across) - 46 * random() ** 3 + 8 * random(), stray: random() < 0.025 ? (random() - 0.5) * 26 : 0, tone: random(), wave: random() * 6, thick: 0.55 + random() * 0.75 };
  }).sort((a, b) => a.front - b.front);

  for (const thread of threads) {
    const at = (v) => {
      const wander = Math.sin(v * 5 + thread.wave) * 1.8 * v + Math.sin(v * 3.1 + thread.lock * 4) * 3.4 * v;
      return { x: 120 + flow(v) + thread.across * spread(v) + wander + thread.stray * v ** 2.4, y: 8 + v * (thread.end - 8) };
    };
    const base = mix(COLOURS[Math.floor(thread.tone * COLOURS.length)], [112, 58, 14], (1 - thread.front) * 0.55);
    const roundness = Math.sqrt(Math.max(0, 1 - thread.across ** 2));
    const lit = 0.46 + 0.62 * Math.max(0, roundness * 0.72 - thread.across * 0.5) + thread.lock * 0.16;
    const gradient = c.createLinearGradient(0, 0, 0, thread.end);
    const sheen = Math.max(0, 1 - Math.abs(thread.across + 0.36) * 2.1) * (0.55 + thread.lock * 0.6) * thread.front;
    const rim = Math.max(0, thread.across - 0.8) * 1.5;
    for (let s = 0; s <= 14; s += 1) {
      const v = s / 14;
      const neck = Math.min(1, 0.28 + v * 8);
      const band = Math.exp(-(((v - 0.2 - thread.lock * 0.02) / 0.09) ** 2)) + 0.7 * Math.exp(-(((v - 0.52 + thread.lock * 0.03) / 0.1) ** 2)) + 0.45 * Math.exp(-(((v - 0.82 - thread.lock * 0.02) / 0.08) ** 2));
      const dark = mix(base.map((n) => n * lit * neck), [255, 238, 184], Math.min(0.72, sheen * band * 0.95 + rim * 0.25));
      gradient.addColorStop(v, css(dark.map((n) => n * (1 - 0.24 * v ** 2))));
    }
    c.strokeStyle = gradient;
    c.lineWidth = thread.thick * 1.35;
    c.beginPath();
    for (let s = 0; s <= 34; s += 1) { const p = at(s / 34); if (s) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }
    c.stroke();
  }
  c.globalCompositeOperation = 'source-atop';
  const shade = c.createLinearGradient(0, 6, 0, 62);
  shade.addColorStop(0, 'rgb(40 18 4 / 0.85)');
  shade.addColorStop(1, 'rgb(40 18 4 / 0)');
  c.fillStyle = shade;
  c.fillRect(0, 0, 240, 70);
  c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 6; i += 1) {
    const y = 36 + i * 3.4;
    const half = spread(y / LONGEST) + 1.5;
    const wrap = c.createLinearGradient(120 - half, 0, 120 + half, 0);
    [[0, '#4a2a0c'], [0.18, '#b67b2c'], [0.32, '#ffe9ae'], [0.44, '#d79c40'], [0.75, '#8a571c'], [0.93, '#c58a3a'], [1, '#4a2a0c']].forEach(([stop, colour]) => wrap.addColorStop(stop, colour));
    c.strokeStyle = 'rgb(30 8 6 / 0.7)';
    c.lineWidth = 3.8;
    c.beginPath(); c.ellipse(120, y - 5, half, 7, 0, 0.02, Math.PI - 0.02); c.stroke();
    c.strokeStyle = wrap;
    c.lineWidth = 2.7;
    c.beginPath(); c.ellipse(120, y - 5, half, 7, 0, 0.02, Math.PI - 0.02); c.stroke();
  }
}
