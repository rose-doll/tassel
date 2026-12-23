export const ANIME = [
  { id: 'focusLines', label: 'Focus lines', group: 'anime', colour: '#0b0a0d', words: 'speed lines manga radial zoom black', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float beat = floor(uTime * 12.0), far = length(p / reachOut()), a = atan(p.y, p.x) / TAU + 0.5, ink = 0.0;
      for (int i = 0; i < 3; i++) { float n = float(i), many = 70.0 + 46.0 * n, k = a * many, cell = floor(k), s = rand(vec2(cell, beat + n * 7.0)); float from = 0.48 + 0.42 * rand(vec2(cell, beat + n + 3.0)), wide = (0.10 + 0.34 * s) * clamp((far - from) * 1.7, 0.0, 1.0); ink = max(ink, inside(abs(fract(k) - 0.5) - wide, many / (TAU * shortSide() * max(length(p), 0.1))) * step(0.42, s) * step(from, far)); }
      return paint(uColour, ink * min(1.0, MUCH));
    }` },
  { id: 'lightFocusLines', label: 'White focus lines', group: 'anime', colour: '#ffffff', words: 'speed lines manga radial zoom burst', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float beat = floor(uTime * 15.0), far = length(p / reachOut()), a = atan(p.y, p.x) / TAU + 0.5, sum = 0.0;
      for (int i = 0; i < 4; i++) { float n = float(i), many = 54.0 + 40.0 * n, k = a * many + rand(vec2(beat, n)), cell = floor(k), s = rand(vec2(cell, beat + n * 5.0)), from = 0.30 + 0.60 * rand(vec2(cell, beat + n + 2.0)); sum += inside(abs(fract(k) - 0.5) - 0.38 * s * clamp((far - from) * 1.4, 0.0, 1.0), 0.07) * step(0.55, s) * ramp(from, from + 0.5, far); }
      return paint(uColour, (sum * 0.9 + 0.35 * ramp(0.7, 1.5, far)) * MUCH);
    }` },
  { id: 'dashLines', label: 'Dash lines', group: 'anime', colour: '#ffffff', words: 'speed run sideways horizontal fast manga', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float sum = 0.0, away = ramp(0.06, 0.55, abs(uv.y - 0.5));
      for (int i = 0; i < 5; i++) { float n = float(i), rows = 26.0 + 22.0 * n, y = p.y * rows + n * 9.0, row = floor(y), pace = 2.6 + 3.2 * rand(vec2(row, n)), x = p.x * 0.7 + uTime * pace + rand(vec2(row, n + 4.0)) * 9.0, at = fract(x), s = rand(vec2(row, floor(x) + n)); sum += inside(abs(fract(y) - 0.5) - 0.34 * s * ramp(0.0, 0.12, at) * ramp(0.95, 0.35, at), 0.10) * step(1.0 - 0.45 * away, s) * (0.95 - 0.12 * n); }
      return paint(uColour, sum * MUCH);
    }` },
  { id: 'dropLines', label: 'Falling lines', group: 'anime', colour: '#ffffff', words: 'speed jump vertical fast manga', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float sum = 0.0, away = ramp(0.04, 0.50, abs(uv.x - 0.5));
      for (int i = 0; i < 5; i++) { float n = float(i), rows = 24.0 + 20.0 * n, x = p.x * rows + n * 9.0, row = floor(x), y = p.y * 0.6 + uTime * (2.4 + 3.0 * rand(vec2(row, n))) + rand(vec2(row, n + 4.0)) * 9.0, at = fract(y), s = rand(vec2(row, floor(y) + n)); sum += inside(abs(fract(x) - 0.5) - 0.34 * s * ramp(0.0, 0.12, at) * ramp(0.95, 0.35, at), 0.10) * step(1.0 - 0.45 * away, s) * (0.95 - 0.12 * n); }
      return paint(uColour, sum * MUCH);
    }` },
  { id: 'impactBurst', label: 'Impact burst', group: 'anime', colour: '#ffd23e', words: 'hit bang comic star pow boom', glsl: `
    float spikes(float a, float seed) { float k = a / TAU * 22.0 + 11.0, cell = floor(k), f = abs(fract(k) - 0.5) * 2.0; return mix(0.56, 0.86 + 0.42 * rand(vec2(cell, seed)), pow(1.0 - f, 1.35)); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float turn = floor(uTime / 0.9), t = fract(uTime / 0.9), grow = 0.55 * (1.0 - pow(1.0 - min(t * 4.0, 1.0), 3.0)) * (1.0 + 0.10 * t), beat = floor(uTime * 12.0), far = length(p), a = atan(p.y, p.x), edge = spikes(a, turn + beat * 0.13) * grow, fade = ramp(1.0, 0.72, t);
      vec4 sum = paint(vec3(0.06, 0.04, 0.05), inside(far - edge - 0.018)); sum = over(paint(uColour, inside(far - edge)), sum); sum = over(paint(mix(uColour, vec3(1.0), 0.75), inside(far - spikes(a + 0.13, turn + 4.0 + beat * 0.17) * grow * 0.66)), sum); return sum * fade * min(1.0, MUCH);
    }` },
  { id: 'inkSplash', label: 'Ink splash', group: 'anime', colour: '#0c0a10', words: 'blood halloween splatter paint blot black brush', glsl: `
    vec4 overlay(vec2 uv) {
      float turn = floor(uTime / 2.4), t = fract(uTime / 2.4), grow = 1.0 - pow(1.0 - min(t * 5.0, 1.0), 3.0); vec2 p = centred(uv) - (rand2(vec2(turn, 3.0)) - 0.5) * 0.5 * reachOut(); float far = length(p), a = atan(p.y, p.x), d = 9.0;
      vec2 around = vec2(cos(a), sin(a)); float rays = pow(noise(around * 3.6 + turn * 9.0), 3.0) * 0.40 + pow(noise(around * 11.0 + turn * 5.0 + 6.0), 4.0) * 0.42; d = far - (0.15 + rays + 0.05 * noise(around * 2.0 + turn)) * grow;
      for (int i = 0; i < 30; i++) { float n = float(i); vec2 s = rand2(vec2(n, turn + 2.0)); float at = s.x * TAU, reach = (0.26 + 0.50 * s.y) * grow; vec2 q = turned(at) * (p - reach * vec2(cos(at), sin(at))); d = min(d, length(q * vec2(0.80, 1.0)) - (0.004 + 0.034 * pow(rand(vec2(n, turn + 5.0)), 4.0)) * grow); }
      return paint(uColour, inside(d, 0.004) * ramp(1.0, 0.82, t) * min(1.0, MUCH));
    }` },
  { id: 'inkEdges', label: 'Ink edges', group: 'anime', colour: '#0c0a10', words: 'brush frame border black manga dark', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), rim = min(uv, 1.0 - uv) * uRes / shortSide(); float beat = floor(uTime * 8.0), side = min(rim.x, rim.y); vec2 lie = rim.x < rim.y ? p.yx : p; float brush = noise(vec2(lie.x * 5.0 + beat * 3.0, 2.0)) * 0.11 + noise(vec2(lie.x * 22.0 + beat * 7.0, 5.0)) * 0.05, hair = noise(vec2(lie.x * 130.0, side * 9.0 + beat));
      float d = side - 0.03 - brush - 0.05 * hair * ramp(0.03, 0.16, side); return paint(uColour, inside(d, 0.004) * (0.92 + 0.08 * hair) * min(1.0, MUCH));
    }` },
  { id: 'aura', label: 'Power aura', group: 'anime', blend: 'normal', colour: '#ff4d5e', words: 'energy flame rage glow edges strong', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), rim = min(uv, 1.0 - uv) * uRes / shortSide(); float near = min(rim.x, (1.0 - uv.y) * uRes.y / shortSide() * 0.8); vec2 q = vec2(p.x * 5.2, p.y * 1.7 + uTime * 2.3); float sway = cloud(q * 0.7) - 0.5, tongue = noise(vec2(q.x * 1.2 + sway * 3.0, q.y)) * 0.6 + noise(vec2(q.x * 2.9 + sway * 4.0, q.y * 2.0)) * 0.4, heat = tongue * 0.36 - near - 0.03;
      vec3 c = uColour * (ramp(-0.13, 0.10, heat) * 0.75 + ramp(0.00, 0.10, heat) * 0.55) + mix(uColour, vec3(1.0), 0.6) * ramp(0.09, 0.20, heat) * 0.9; return light(c * 1.25 * MUCH);
    }` },
  { id: 'electricity', label: 'Electricity', group: 'anime', blend: 'screen', colour: '#7fd8ff', words: 'lightning sparks shock bolt zap blue', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float beat = floor(uTime * 14.0), glow = 0.0;
      for (int i = 0; i < 7; i++) {
        float n = float(i), hold = floor(uTime * 3.1 + n * 0.37), on = step(0.30, rand(vec2(beat, n + 40.0))); vec2 a = (rand2(vec2(hold, n)) - 0.5) * 2.1 * reachOut(), b = a + turned(rand(vec2(hold, n + 9.0)) * TAU) * vec2(0.45 + 0.55 * rand(vec2(hold, n + 5.0)), 0.0), along = b - a; float size = length(along); vec2 way = along / size, q = p - a; float x = dot(q, way), y = dot(q, vec2(-way.y, way.x)), share = clamp(x / size, 0.0, 1.0), rope = share * (1.0 - share) * 4.0;
        y -= ((noise(vec2(x * 9.0, beat + n * 5.0)) - 0.5) * 0.26 + (noise(vec2(x * 34.0, beat + n * 3.0)) - 0.5) * 0.10) * rope; float d = length(vec2(max(abs(x - size * 0.5) - size * 0.5, 0.0), y)); glow += on * (0.0060 / (d + 0.0018) + 0.22 * exp(-d * 20.0)) * (0.35 + 0.65 * rope);
      }
      return light((uColour * glow * 1.1 + ramp(0.9, 2.2, glow) * 1.4) * 1.15 * MUCH);
    }` },
  { id: 'energyRings', label: 'Energy rings', group: 'anime', blend: 'screen', colour: '#ffe3a1', words: 'shockwave circle wave burst power', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv) * vec2(1.0, 1.25); float far = length(p), a = atan(p.y, p.x); vec3 sum = vec3(0.0);
      for (int i = 0; i < 3; i++) { float n = float(i), t = fract(uTime * 0.9 + n / 3.0), turn = floor(uTime * 0.9 + n / 3.0), size = 1.3 * pow(t, 0.6), wide = 0.10 * (1.0 - t) + 0.004; float rough = noise(vec2(a * 7.0, turn * 3.0 + n)) * 0.05 + noise(vec2(a * 26.0, turn + n)) * 0.03, d = far - size - rough; float crest = ramp(wide, 0.0, abs(d)) * (d < 0.0 ? 0.6 : 1.0) + 0.8 * inside(abs(d) - 0.003, 0.004); sum += (uColour * crest + crest * crest * 0.35) * (1.0 - t) * (1.0 - t) * 2.2; }
      return light(sum * MUCH);
    }` },
  { id: 'swordSlash', label: 'Sword slash', group: 'anime', blend: 'screen', colour: '#eaf4ff', words: 'cut blade line sharp attack fight', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 2; i++) {
        float n = float(i), beat = uTime / 0.9 + n * 0.5, turn = floor(beat), t = fract(beat), reach = 0.95 * length(reachOut()) + 0.2; vec2 q = turned((rand(vec2(turn, n + 1.0)) - 0.5) * 2.4 + (n - 0.5) * 1.5) * (p - (rand2(vec2(turn, n + 3.0)) - 0.5) * 0.6); q.y += 0.26 * q.x * q.x - 0.05; float head = -reach + 2.3 * reach * min(t * 5.0, 1.0), tail = -reach + 2.3 * reach * clamp(t * 1.9 - 0.28, 0.0, 1.0), on = ramp(tail - 0.02, tail + 0.55, q.x) * step(q.x, head), wide = (0.034 * exp(-q.x * q.x * 1.3) * (1.0 - 0.7 * t) + 0.0015) * ramp(0.0, 0.42, head - q.x);
        sum += (inside(abs(q.y) - wide, 0.003) * 2.2 + uColour * exp(-max(abs(q.y) - wide, 0.0) * 24.0) * 0.55 * exp(-q.x * q.x * 0.8) * ramp(0.0, 0.30, head - q.x)) * on * ramp(1.0, 0.45, t);
      }
      return light(sum * uColour * 1.3 * MUCH);
    }` },
  { id: 'hitSparks', label: 'Hit sparks', group: 'anime', blend: 'screen', colour: '#ffb648', words: 'punch impact metal fight burst', glsl: `
    vec4 overlay(vec2 uv) {
      float turn = floor(uTime / 0.8), t = fract(uTime / 0.8) * 0.8; vec2 p = centred(uv) - (rand2(vec2(turn, 5.0)) - 0.5) * 0.7 * reachOut(); vec3 sum = vec3(0.0);
      for (int i = 0; i < 26; i++) { float n = float(i), a = rand(vec2(n, turn)) * TAU, pace = 0.35 + 1.1 * pow(rand(vec2(n, turn + 2.0)), 1.6), go = pace * (1.0 - exp(-t * 4.0)); vec2 way = vec2(cos(a), sin(a)), head = way * go + vec2(0.0, 0.55 * t * t), tail = way * max(0.0, go - 0.30 * pace * exp(-t * 3.2)) + vec2(0.0, 0.42 * t * t); float d = lineShape(p, tail, head), wide = 0.0010 + 0.0022 * rand(vec2(n, 7.0)); sum += (uColour * 0.0032 / (d + 0.0022) * exp(-d * 22.0) + 1.6 * inside(d - wide, 0.0025)) * exp(-t * 1.5) * ramp(0.8, 0.55, t); }
      sum += (uColour + 0.7) * (0.012 / (dot(p, p) + 0.006) + 2.0 * twinkle(turned(0.4 + turn) * p, 0.70)) * exp(-t * 5.0); return light(sum * 1.4 * MUCH);
    }` },
  { id: 'windSwirls', label: 'Wind', group: 'anime', colour: '#e8fff6', words: 'breeze gust swirl air green lines', glsl: `
    float gust(vec2 q, float n, float turn, float t) {
      float ink = 9.0, head = -0.75 + 2.3 * t, wave = 0.05 * sin(q.x * 4.5 + n * 2.0 + turn); float fade = ramp(head - 0.95, head - 0.15, q.x) * step(q.x, min(head, 0.42)) * step(-0.75, q.x) * max(step(0.42, head), ramp(head, head - 0.22, q.x));
      ink = abs(q.y - wave * ramp(0.42, 0.0, q.x)) - 0.0125 * fade; if (fade <= 0.001) ink = 9.0; vec2 c = q - vec2(0.42, -0.11); float a = fract(atan(c.x, c.y) / TAU), far = length(c), r = 0.11 * (1.0 - 0.55 * a), run = clamp((head - 0.42) * 1.6, 0.0, 1.0);
      if (a < run * 0.96) ink = min(ink, abs(far - r) - 0.0115 * (1.0 - a) * ramp(0.0, 0.10, run - a)); return ink;
    }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float sum = 0.0;
      for (int i = 0; i < 8; i++) {
        float n = float(i), beat = uTime * (0.55 + 0.15 * rand(vec2(n, 1.0))) + rand(vec2(n, 2.0)), turn = floor(beat), t = fract(beat); vec2 at = (rand2(vec2(turn, n + 3.0)) - 0.5) * 1.7 * reachOut(); float size = 0.55 + 0.6 * rand(vec2(turn, n)), flip = rand(vec2(turn, n + 8.0)) > 0.5 ? 1.0 : -1.0, show = ramp(1.0, 0.80, t); vec2 q = (p - at) / size; q.y *= flip;
        sum += inside(gust(q, n, turn, t), 0.0035) * show; vec2 k = q - vec2(-0.10, 0.045); sum += 0.75 * inside(abs(k.y - 0.03 * sin(k.x * 4.5 + n)) - 0.0085 * ramp(-0.5, -0.1, k.x) * ramp(0.42, 0.1, k.x) * ramp(-0.75 + 2.3 * t, -0.97 + 2.3 * t, k.x), 0.0035) * show * step(abs(k.x), 0.42) * step(k.x, -0.75 + 2.3 * t);
      }
      return paint(uColour, sum * 0.95 * MUCH);
    }` },
  { id: 'screentone', label: 'Manga dots', group: 'anime', colour: '#15131a', words: 'halftone screentone comic shade gradient', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), q = turned(0.7854) * p * 46.0; float shade = clamp(0.62 * ramp(0.50, 1.10, uv.y + 0.08 * sin(uv.x * 3.0 + uTime * 0.5)) + 0.55 * ramp(0.75, 1.15, length((uv - 0.5) * vec2(1.35, 1.2)) * 1.35), 0.0, 1.0); vec2 d = fract(q) - 0.5; float r = sqrt(shade) * 0.62;
      return paint(uColour, inside(length(d) - r + 0.02, 46.0 / shortSide()) * step(0.02, shade) * min(1.0, 0.9 * MUCH));
    }` },
  { id: 'gloomLines', label: 'Gloom lines', group: 'anime', colour: '#2a2f63', words: 'sad despair shock dark top manga', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float ink = 0.0, beat = floor(uTime * 6.0);
      for (int i = 0; i < 2; i++) { float n = float(i), many = 46.0 + 38.0 * n, x = p.x * many, cell = floor(x), s = rand(vec2(cell, n)); float end = 0.18 + 0.42 * s + 0.012 * rand(vec2(cell, beat)); ink = max(ink, inside(abs(fract(x) - 0.5) - (0.10 + 0.16 * rand(vec2(cell, n + 2.0))) * ramp(end, end * 0.35, uv.y), many / shortSide()) * step(uv.y, end) * (0.9 - 0.25 * n)); }
      return paint(uColour, (ink + 0.62 * ramp(0.62, -0.05, uv.y) * (1.0 - ink)) * min(1.1, MUCH));
    }` },
  { id: 'dreamFlowers', label: 'Dreamy flowers', group: 'anime', colour: '#ffc2dd', words: 'shoujo romance blush bloom love pink cute', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = paint(mix(uColour, vec3(1.0), 0.35), 0.30 * ramp(0.35, 0.95, length((uv - 0.5) * 1.6)));
      for (int i = 0; i < 16; i++) {
        float n = float(i), a = n / 16.0 * TAU + 0.35 * rand(vec2(n, 1.0)), away = 0.80 + 0.28 * rand(vec2(n, 2.0)), size = 0.10 + 0.15 * rand(vec2(n, 3.0)); vec2 at = reachOut() * away * vec2(cos(a), sin(a)) * vec2(1.05, 1.0) + 0.012 * vec2(sin(uTime * 0.8 + n), cos(uTime * 0.7 + n * 2.0)), q = turned(uTime * 0.12 * (rand(vec2(n, 4.0)) - 0.5) * 4.0 + n) * (p - at) / size; if (dot(q, q) > 1.1) continue;
        float turn = atan(q.y, q.x), far = length(q), petal = 0.62 + 0.34 * abs(cos(turn * 2.5)) - 0.10 * exp(-squared(fract(turn * 5.0 / TAU) - 0.5) * 90.0), body = inside(far - petal, 0.03), vein = 0.5 + 0.5 * cos(turn * 25.0); vec3 c = mix(mix(uColour, vec3(1.0, 0.55, 0.70), 0.35), mix(uColour, vec3(1.0), 0.75), ramp(0.08, 0.80, far)) - 0.05 * vein * ramp(0.8, 0.2, far); c = mix(c, vec3(1.0, 0.86, 0.45), inside(far - 0.13 - 0.02 * cos(turn * 9.0), 0.03)); sum = over(paint(c, body * 0.96), sum);
      }
      for (int i = 0; i < 10; i++) { float n = float(i); vec2 at = (rand2(vec2(n, 30.0)) - 0.5) * 1.9 * reachOut(); sum = over(paint(vec3(1.0), twinkle(p - at, 0.09 * max(0.03, sin(uTime * 1.5 + n * 2.4))) * 1.4), sum); }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'smokeBurst', label: 'Smoke burst', group: 'anime', colour: '#f3f0ea', words: 'puff dust cloud landing explosion poof', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float turn = floor(uTime / 1.4), t = fract(uTime / 1.4), grow = 1.0 - pow(1.0 - t, 3.0), body = 9.0, shade = 9.0;
      for (int i = 0; i < 22; i++) { float n = float(i), a = n / 22.0 * TAU + rand(vec2(n, turn)), reach = (0.20 + 0.34 * rand(vec2(n, turn + 2.0))) * grow, r = (0.07 + 0.12 * rand(vec2(n, turn + 4.0))) * (0.35 + 0.65 * grow) * ramp(1.05, 0.45, t); vec2 at = reach * vec2(cos(a), sin(a) * 0.86) - vec2(0.0, 0.10 * t); body = min(body, length(p - at) - r); shade = min(shade, length(p - at - vec2(-0.022, -0.030)) - r * 0.86); }
      float hole = length(p) - 0.42 * ramp(0.25, 1.0, t); body = max(body, -hole); vec3 c = mix(uColour * vec3(0.66, 0.64, 0.72), uColour, inside(shade, 0.004)); vec4 sum = paint(vec3(0.16, 0.13, 0.18), inside(body - 0.007)); sum = over(paint(c, inside(body)), sum); return sum * min(1.0, MUCH) * step(0.004, grow) * ramp(1.0, 0.93, t);
    }` },
];
