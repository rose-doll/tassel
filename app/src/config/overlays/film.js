export const FILM = [
  { id: 'filmDust', label: 'Film dust', group: 'film', words: 'specks hair old movie vintage dirt', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float beat = floor(uTime * 12.0), white = 0.0;
      for (int i = 0; i < 3; i++) {
        float n = float(i); vec2 q = p * (3.0 + 4.0 * n) + rand2(vec2(beat, n)) * 40.0, d = spot(q, 0.6, beat + n);
        d += 0.05 * (rand2(floor(q * 9.0)) - 0.5); float r = 0.024 + 0.075 * pow(chance(q, 4.0), 3.0);
        white += inside(length(d * vec2(1.0, 0.6 + chance(q, 6.0))) - r, 0.012) * step(0.58, chance(q, beat + 8.0));
      }
      vec2 h = p * 1.1 + rand2(vec2(beat, 9.0)) * 30.0, k = turned(chance(h, beat) * TAU) * spot(h, 0.3, beat);
      float bend = 0.10 * sin(k.x * 11.0 + chance(h, 2.0) * 6.0); white += inside(abs(k.y - bend) - 0.0050, 0.004) * step(abs(k.x), 0.20) * step(0.66, chance(h, beat + 3.0));
      return paint(vec3(1.0, 0.98, 0.94), white * 0.85 * MUCH);
    }` },
  { id: 'filmScratches', label: 'Film scratches', group: 'film', words: 'lines old movie vintage damaged vertical', glsl: `
    vec4 overlay(vec2 uv) {
      float beat = floor(uTime * 12.0), sum = 0.0;
      for (int i = 0; i < 9; i++) {
        float n = float(i), stay = floor(uTime * (0.8 + rand(vec2(n, 1.0)) * 2.4) + n * 3.0), x = rand(vec2(stay, n)) + 0.004 * (rand(vec2(beat, n)) - 0.5);
        float wander = 0.004 * sin(uv.y * (3.0 + 5.0 * rand(vec2(n, stay))) + stay), wide = (0.4 + 1.3 * rand(vec2(n, stay + 3.0))) / uRes.x * shortSide() / 700.0;
        float line = inside(abs(uv.x - x - wander) - wide, 1.2 / uRes.x), broken = ramp(0.30, 0.52, noise(vec2(uv.y * 7.0 + stay * 5.0, beat * 0.4 + n)));
        sum += line * broken * step(0.45, rand(vec2(stay, n + 7.0))) * (0.35 + 0.65 * rand(vec2(beat, n + 2.0)));
      }
      return paint(vec3(1.0, 0.97, 0.90), sum * 0.8 * MUCH);
    }` },
  { id: 'filmGrain', label: 'Film grain', group: 'film', blend: 'overlay', words: 'noise texture vintage cinema grainy', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = uv * uRes / max(1.0, shortSide() / 620.0); float beat = floor(uTime * 24.0);
      float g = (noise(p + rand2(vec2(beat, 1.0)) * 300.0) + rand(floor(p * 1.4) + beat) - 1.0) * 0.5 + (noise(p * 0.42 + beat * 7.0) - 0.5) * 0.5;
      return vec4(vec3(clamp(0.5 + g * 0.34 * MUCH, 0.0, 1.0)), 1.0);
    }` },
  { id: 'filmBurn', label: 'Film burn', group: 'film', blend: 'screen', words: 'melt fire orange edges transition', glsl: `
    vec4 overlay(vec2 uv) {
      float t = uTime * 0.6, a = cloud(uv * 2.6 + vec2(t * 0.5, -t)), pulse = 0.5 + 0.5 * sin(uTime * 0.9) * sin(uTime * 0.37 + 1.0);
      vec2 rim = min(uv, 1.0 - uv); float burn = a * 0.85 + 0.34 * pulse - min(rim.x, rim.y) * 1.7 - 0.12;
      float hot = ramp(0.22, 0.62, burn), core = ramp(0.52, 0.80, burn);
      return light((vec3(1.0, 0.20, 0.02) * hot * 1.6 + vec3(1.0, 0.66, 0.16) * core * 2.2) * MUCH);
    }` },
  { id: 'filmCountdown', label: 'Countdown', group: 'film', words: 'three two one start leader intro numbers', glsl: `
    float three(vec2 p) {
      vec2 q = vec2(p.x, abs(p.y) - 0.115), tip = 0.115 * vec2(-0.90, 0.43); float gap = q.x < 0.0 && q.y < -tip.y / tip.x * -q.x ? 1.0 : 0.0;
      return gap > 0.5 ? min(length(q - tip), length(q - vec2(-0.012, -0.115))) : abs(length(q) - 0.115);
    }
    float two(vec2 p) {
      vec2 q = p - vec2(0.0, -0.10); float arc = q.y > 0.065 && q.x < 0.10 ? 1.0 : abs(length(q) - 0.13);
      if (q.x < 0.0 && q.y > -0.02) arc = length(q - vec2(-0.13, -0.02));
      return min(arc, min(lineShape(p, vec2(0.105, -0.03), vec2(-0.13, 0.23)), lineShape(p, vec2(-0.13, 0.23), vec2(0.14, 0.23))));
    }
    float one(vec2 p) { return min(lineShape(p, vec2(0.02, -0.23), vec2(0.02, 0.23)), lineShape(p, vec2(0.02, -0.23), vec2(-0.08, -0.14))); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv) + 0.004 * (rand2(vec2(floor(uTime * 12.0), 1.0)) - 0.5); float turn = fract(uTime), n = mod(floor(uTime), 3.0), a = fract(atan(p.x, -p.y) / TAU);
      vec3 c = vec3(0.80, 0.77, 0.69) * (a < turn ? 0.72 : 1.0) * (0.94 + 0.10 * noise(uv * uRes * 0.4 + floor(uTime * 12.0) * 9.0)); float dark = 0.0;
      dark = max(dark, inside(min(ringShape(p, 0.40, 0.005), ringShape(p, 0.345, 0.004)))); dark = max(dark, inside(min(abs(p.x), abs(p.y)) - 0.002) * 0.8);
      dark = max(dark, inside(lineShape(p, vec2(0.0), 2.0 * vec2(sin(turn * TAU), -cos(turn * TAU))) - 0.003));
      float shape = n < 0.5 ? three(p) : n < 1.5 ? two(p) : one(p); dark = max(dark, inside(shape - 0.034));
      return paint(mix(c, vec3(0.09, 0.08, 0.08), dark), min(1.0, uAmount * 2.0));
    }` },
  { id: 'projector', label: 'Projector flicker', group: 'film', blend: 'multiply', words: 'old cinema brightness dark edges vintage', glsl: `
    vec4 overlay(vec2 uv) {
      float beat = floor(uTime * 18.0), flick = 0.80 + 0.20 * rand(vec2(beat, 2.0)) * (0.6 + 0.4 * sin(uTime * 7.0)); vec2 p = uv - 0.5;
      float edge = ramp(0.80, 0.26, length(p * vec2(1.0, 1.05))), shade = mix(1.0, flick * mix(0.30, 1.0, edge), min(MUCH, 1.6) * 0.8);
      return vec4(vec3(1.0, 0.96, 0.86) * shade, 1.0);
    }` },
  { id: 'tapeNoise', label: 'Tape noise', group: 'film', words: 'vhs tracking lines retro glitch static', glsl: `
    vec4 overlay(vec2 uv) {
      float beat = floor(uTime * 24.0), row = floor(uv.y * 240.0), sum = 0.0, low = ramp(0.90, 0.99, uv.y + 0.02 * sin(uTime * 3.0));
      float band = fract(uTime * 0.11) * 1.4 - 0.2, near = exp(-squared((uv.y - band) * 22.0)), dash = rand(vec2(row, beat)), at = rand(vec2(row, beat + 5.0));
      float streak = step(1.0 - 0.75 * max(low, near * 0.8) - 0.018, dash) * ramp(0.0, 0.01, uv.x - at) * exp(-max(uv.x - at, 0.0) * (4.0 + 16.0 * rand(vec2(row, 3.0))));
      sum = streak + (low * 0.60 + near * 0.28) * rand(vec2(floor(uv.x * 320.0), row) + beat); vec3 c = mix(vec3(1.0), rainbow(rand(vec2(row, beat + 9.0))), 0.25 * low);
      return paint(c, sum * MUCH);
    }` },
  { id: 'tvStatic', label: 'TV static', group: 'film', words: 'snow noise television signal lost', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = floor(uv * uRes / shortSide() * 260.0); float beat = floor(uTime * 24.0), n = rand(p + beat * 1.7);
      n *= 0.75 + 0.25 * sin(uv.y * 520.0); n += 0.18 * exp(-squared((uv.y - fract(uTime * 0.4)) * 9.0));
      return paint(vec3(n * 0.97, n, n * 1.04), min(1.0, 0.62 * MUCH));
    }` },
  { id: 'glitchBars', label: 'Glitch bars', group: 'film', words: 'digital broken screen blocks error', glsl: `
    vec4 overlay(vec2 uv) {
      float beat = floor(uTime * 9.0), burst = step(0.45, noise(vec2(uTime * 1.7, 3.0))); vec4 sum = vec4(0.0);
      for (int i = 0; i < 9; i++) {
        float n = float(i); vec2 at = rand2(vec2(beat, n)), size = vec2(0.05 + 0.34 * rand(vec2(n, beat + 1.0)), 0.004 + 0.030 * squared(rand(vec2(n, beat + 2.0))));
        vec2 d = abs(uv - at) - size; float hit = step(max(d.x, d.y), 0.0), kind = rand(vec2(n, beat + 4.0));
        vec3 c = kind < 0.3 ? vec3(0.05, 1.0, 0.95) : kind < 0.6 ? vec3(1.0, 0.08, 0.45) : kind < 0.8 ? vec3(1.0) : vec3(0.05);
        float lines = 0.55 + 0.45 * step(0.5, fract(uv.y * uRes.y / 6.0)); sum = over(paint(c, hit * lines * 0.85 * step(0.4, rand(vec2(n, beat + 6.0)))), sum);
      }
      return sum * burst * min(1.0, MUCH);
    }` },
  { id: 'oldPaper', label: 'Old paper', group: 'film', blend: 'multiply', words: 'texture vintage brown stain letter parchment', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float fibre = noise(p * vec2(320.0, 90.0)) * 0.5 + noise(turned(1.1) * p * vec2(260.0, 70.0)) * 0.5, stain = cloud(p * 2.2 + 4.0), fleck = 0.5 * ramp(0.86, 1.0, noise(turned(0.7) * p * 95.0 + 9.0) * (0.55 + 0.6 * noise(p * 13.0)));
      vec2 rim = min(uv, 1.0 - uv) * uRes / shortSide(); float edge = ramp(0.0, 0.26, min(rim.x, rim.y) + 0.16 * (cloud(p * 5.0) - 0.5));
      vec3 c = mix(vec3(0.78, 0.60, 0.38), vec3(0.98, 0.91, 0.77), edge) * (0.90 + 0.12 * fibre); c *= mix(vec3(1.0), vec3(0.86, 0.74, 0.56), ramp(0.48, 0.66, stain) * 0.8); c *= 1.0 - 0.25 * fleck;
      return vec4(mix(vec3(1.0), c, min(1.0, MUCH)), 1.0);
    }` },
  { id: 'creasedPaper', label: 'Creased paper', group: 'film', blend: 'multiply', words: 'crumpled fold texture poster wrinkles', glsl: `
    float creases(vec2 p) {
      float sum = 0.0;
      for (int i = 0; i < 9; i++) {
        float n = float(i); vec2 q = turned(rand(vec2(n, 5.0)) * TAU) * p + rand2(vec2(n, 2.0)) - 0.5; float side = q.y + 0.05 * (noise(q * 4.0 + n * 9.0) - 0.5);
        sum += (step(0.0, side) - 0.5) * exp(-abs(side) * (5.0 + 9.0 * rand(vec2(n, 8.0)))) * (0.4 + 0.6 * noise(vec2(q.x * 3.0, n)));
      }
      return sum;
    }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float shade = 0.90 + 0.17 * creases(p) + 0.09 * creases(p * 2.3 + 0.4) + 0.05 * (noise(uv * uRes * 0.5) - 0.5);
      return vec4(mix(vec3(1.0), clamp(vec3(1.0, 0.985, 0.96) * shade, 0.0, 1.0), min(1.6, MUCH)), 1.0);
    }` },
  { id: 'dirtyLens', label: 'Dirty lens', group: 'film', blend: 'screen', colour: '#ffe2bd', words: 'smudge scratches glass camera dust glow', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec2 sun = vec2(0.4 * sin(uTime * 0.35), -0.35 + 0.15 * cos(uTime * 0.27)); float lit = 0.48 + 1.4 * exp(-length(p - sun) * 1.8), sum = 0.0;
      for (int i = 0; i < 3; i++) { float n = float(i); vec2 q = p * (2.5 + 3.5 * n) + n * 7.0, d = spot(q, 0.6, n); float r = 0.05 + 0.12 * chance(q, 2.0), l = length(d); sum += ramp(r, r * 0.7, l) * (0.35 + 0.5 * ramp(r * 0.5, r, l)) * step(0.5, chance(q, 5.0)) * (0.5 - 0.12 * n); }
      sum += 0.30 * ramp(0.42, 0.80, cloud(p * vec2(1.4, 2.1) + 3.0)) * (0.7 + 0.3 * noise(turned(0.6) * p * vec2(9.0, 90.0)));
      for (int i = 0; i < 7; i++) { float n = float(i); vec2 q = turned(rand(vec2(n, 3.0)) * TAU) * (p - (rand2(vec2(n, 6.0)) - 0.5) * 2.0 * reachOut()); sum += 0.5 * inside(abs(q.y + q.x * q.x * 0.6) - 0.0009, 0.0018) * ramp(0.26, 0.05, abs(q.x)); }
      return light(uColour * sum * lit * 1.5 * MUCH);
    }` },
];
