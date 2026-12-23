export const WEATHER = [
  { id: 'softSnow', label: 'Soft snow', group: 'weather', colour: '#ffffff', words: 'winter christmas falling flakes', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float sum = 0.0;
      for (int i = 0; i < 7; i++) {
        float n = float(i), many = 2.2 + 1.5 * n; vec2 q = p * many + vec2(0.35 * sin(uTime * 0.6 + n * 2.0) + uTime * 0.10 * many * 0.3, -uTime * (0.55 + 0.16 * n)) + n * 13.0; vec2 d = spot(q, 0.55, n);
        d.x += 0.10 * sin(uTime * 1.1 + chance(q, 3.0) * TAU); float r = 0.05 + 0.08 * chance(q, 5.0), blur = i < 2 ? 0.10 : 0.045; sum += inside(length(d) - r, blur) * step(0.35, chance(q, 7.0)) * (i < 2 ? 0.42 : 0.9);
      }
      return paint(uColour, sum * MUCH);
    }` },
  { id: 'blizzard', label: 'Blizzard', group: 'weather', colour: '#f2f8ff', words: 'snow storm wind heavy winter', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = turned(-0.42) * centred(uv); float sum = 0.0;
      for (int i = 0; i < 9; i++) {
        float n = float(i), many = 2.6 + 1.7 * n; vec2 stretch = vec2(0.42, 1.0), q = p * many * stretch + vec2(-uTime * (3.4 + 0.75 * n), sin(uTime * 1.6 + n) * 0.5 + n * 17.0); float shift = rand(vec2(floor(q.y), n)); q.x += shift * 9.0;
        vec2 d = spot(q, 0.42, n) * vec2(1.0, 1.0); float r = 0.045 + 0.075 * chance(q, 4.0); sum += inside(length(d * vec2(0.50, 1.0)) - r, 0.055) * step(0.30, chance(q, 6.0)) * (i < 2 ? 0.40 : 0.85);
      }
      float haze = ramp(0.30, 0.85, cloud(p * vec2(0.9, 2.6) + vec2(-uTime * 1.5, 0.0))) * 0.42; return paint(uColour, (min(sum, 1.0) * 0.85 + haze) * MUCH);
    }` },
  { id: 'heavyRain', label: 'Heavy rain', group: 'weather', colour: '#d5e6f7', words: 'storm water wet drops sad', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float sum = 0.0, ground = reachOut().y;
      for (int i = 0; i < 5; i++) {
        float n = float(i); vec2 many = vec2(16.0 + 11.0 * n, 1.3 + 0.35 * n), q = turned(0.09) * p * many + vec2(n * 9.0, 0.0); q.y -= uTime * (7.5 - 0.5 * n) + chance(vec2(q.x, 0.0), n) * 30.0;
        vec2 d = fract(q) - 0.5; d.x -= (chance(q, 2.0) - 0.5) * 0.6; sum += ramp(0.055 + 0.02 * n, 0.0, abs(d.x)) * ramp(-0.46, 0.30, d.y) * ramp(0.36, 0.30, d.y) * step(0.42, chance(q, 4.0)) * (0.60 - 0.08 * n);
      }
      for (int i = 0; i < 3; i++) {
        float n = float(i), beat = uTime * 2.6 + n * 0.33; vec2 q = vec2(p.x * 7.0 + n * 5.0, (p.y - ground + 0.30) * 9.0); float life = fract(beat + chance(q, 2.0)), turn = floor(beat + chance(q, 2.0)); vec2 d = fract(q) - 0.5 - (rand2(floor(q) + turn) - 0.5) * 0.5;
        sum += inside(abs(length(d * vec2(1.0, 2.6)) - 0.30 * life) - 0.02, 0.05) * (1.0 - life) * step(-0.2, q.y) * 0.55;
      }
      return paint(uColour, sum * MUCH);
    }` },
  { id: 'wetGlass', label: 'Rain on glass', group: 'weather', words: 'window drops water condensation sad', glsl: `
    vec2 bead(vec2 d, float r) { return length(d) < r ? d / r : vec2(9.0); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), hit = vec2(9.0); float trail = 0.0;
      for (int i = 0; i < 3; i++) {
        float n = float(i); vec2 q = p * (6.0 + 6.0 * n) + n * 11.0, d = spot(q, 0.5, n); float life = fract(uTime * 0.07 + chance(q, 2.0)); d.y *= 0.86; d.x += 0.03 * sin(d.y * 18.0);
        vec2 b = bead(d, (0.09 + 0.18 * chance(q, 5.0)) * ramp(0.0, 0.06, life) * ramp(1.0, 0.9, life) * step(0.35, chance(q, 7.0)) + 0.0001); if (b.x < 8.0) hit = b;
      }
      for (int i = 0; i < 2; i++) {
        float n = float(i); vec2 q = vec2(p.x * (4.0 + 2.5 * n) + n * 3.0, 0.0); float lane = floor(q.x), pace = 0.10 + 0.16 * rand(vec2(lane, n)), life = fract(uTime * pace + rand(vec2(lane, n + 2.0))), y = -reachOut().y - 0.1 + life * (2.0 * reachOut().y + 0.4) + 0.03 * sin(uTime * 3.0 + lane);
        float x = (fract(q.x) - 0.5 - (rand(vec2(lane, 5.0)) - 0.5) * 0.4) / (4.0 + 2.5 * n) + 0.012 * sin(p.y * 14.0 + lane * 3.0); vec2 d = vec2(x, (p.y - y) * 0.72), b = bead(d, 0.022); if (b.x < 8.0) hit = b;
        trail += inside(abs(x) - 0.008, 0.005) * step(p.y, y) * ramp(0.75, 0.0, y - p.y) * 0.30 * (0.6 + 0.4 * noise(vec2(p.y * 40.0, lane)));
      }
      vec4 sum = paint(vec3(0.86, 0.92, 1.0), trail * MUCH); if (hit.x > 8.0) return sum;
      float high = exp(-dot(hit - vec2(-0.35, -0.42), hit - vec2(-0.35, -0.42)) * 16.0), rim = ramp(0.55, 1.0, length(hit)), low = ramp(-0.1, 0.9, hit.y);
      return over(paint(mix(vec3(0.10, 0.13, 0.20), vec3(1.0), clamp(high * 1.4 + low * 0.7 * (1.0 - rim), 0.0, 1.0)), (0.10 + 0.40 * rim + high + 0.32 * low) * ramp(1.0, 0.9, length(hit)) * min(1.4, MUCH)), sum);
    }` },
  { id: 'sakura', label: 'Cherry blossom', group: 'weather', colour: '#ffb7cf', words: 'petals sakura pink spring anime falling flowers', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 5; i++) {
        float n = float(i), many = 5.2 - 0.85 * n; vec2 q = p * many + vec2(-uTime * (0.55 + 0.1 * n) + 0.4 * sin(uTime * 0.7 + n), -uTime * (0.75 + 0.12 * n)) + n * 19.0, d = spot(q, 0.35, n);
        float s = chance(q, 3.0), spin = uTime * (0.8 + s) + s * TAU, tilt = 0.35 + 0.65 * abs(sin(uTime * (1.1 + s) + s * 9.0)); d = turned(spin) * d; d.y /= tilt; float size = 0.13 + 0.10 * chance(q, 5.0); vec2 k = d / size;
        float shape = length(vec2(k.x * (1.62 + 0.62 * k.y), k.y)) - 1.0 + 0.20 * exp(-abs(k.x) * 11.0) * ramp(0.4, 1.0, -k.y); vec3 c = mix(uColour, vec3(1.0), 0.45 * ramp(-0.9, 0.6, -k.y)) * (0.80 + 0.20 * tilt) - 0.10 * exp(-abs(k.x) * 14.0);
        sum = over(paint(c, inside(shape, i > 3 ? 0.45 : 0.08) * step(0.52, chance(q, 7.0)) * (i > 3 ? 0.7 : 0.96)), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'autumnLeaves', label: 'Autumn leaves', group: 'weather', words: 'fall orange falling maple tree', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 4.2 - 0.7 * n; vec2 q = p * many + vec2(uTime * 0.35 + 0.5 * sin(uTime * 0.6 + n * 2.0), -uTime * (0.62 + 0.1 * n)) + n * 23.0, d = spot(q, 0.25, n); float s = chance(q, 3.0), tilt = 0.4 + 0.6 * abs(cos(uTime * (0.9 + s) + s * 8.0)); d = turned(uTime * (s - 0.5) * 2.4 + s * TAU) * d; d.x /= tilt;
        vec2 k = d / (0.24 + 0.08 * chance(q, 5.0)); float along = k.y * 0.5 + 0.5, wide = 0.60 * pow(max(0.0, sin(3.14159 * pow(clamp(along, 0.0, 1.0), 0.75))), 0.8) * (1.0 + 0.10 * sin(k.y * 26.0)), leaf = inside(abs(k.x) - wide, 0.05) * step(abs(k.y), 1.0);
        float vein = max(exp(-abs(k.x) * 34.0), 0.55 * exp(-abs(fract(k.y * 3.2 + abs(k.x) * 1.8) - 0.5) * 24.0)), stalk = inside(lineShape(k, vec2(0.0, 0.9), vec2(0.06, 1.35)) - 0.035, 0.03);
        vec3 c = mix(vec3(0.78, 0.20, 0.07), vec3(0.96, 0.62, 0.13), chance(q, 8.0)); c = mix(c, vec3(0.50, 0.23, 0.08), 0.6 * step(0.8, chance(q, 9.0))) * (0.75 + 0.30 * tilt + 0.14 * k.x) - 0.16 * vein * (1.0 - stalk); sum = over(paint(c, max(leaf, stalk) * step(0.55, chance(q, 7.0))), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'fog', label: 'Fog', group: 'weather', colour: '#e4ebf2', words: 'mist haze smoke spooky halloween drift', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float a = cloud(p * vec2(1.1, 2.0) + vec2(uTime * 0.13, 0.0)), b = cloud(p * vec2(1.9, 3.1) + vec2(-uTime * 0.09, 6.0 + a)); float thick = ramp(0.28, 0.78, a * 0.6 + b * 0.5) * mix(0.35, 1.0, ramp(-0.15, 1.0, uv.y));
      return paint(uColour, thick * 0.9 * MUCH);
    }` },
  { id: 'risingSmoke', label: 'Smoke', group: 'weather', colour: '#d9d9de', words: 'steam rising vapour coloured bomb', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float up = 1.0 - uv.y; vec2 q = vec2(p.x * 1.5, p.y * 1.15 + uTime * 0.34), sway = vec2(cloud(q * 1.1 + vec2(0.0, uTime * 0.12)), cloud(q * 1.1 + vec2(7.0, uTime * 0.10))) - 0.5; vec2 at = q * 1.5 + sway * 1.5; float a = cloud(at), above = cloud(at + vec2(-0.16, -0.22)), body = ramp(0.34, 0.74, a + 0.34 * (0.50 - up));
      return paint(uColour * clamp(0.88 + (a - above) * 1.05, 0.62, 1.08), body * ramp(1.10, 0.40, up) * 0.95 * MUCH);
    }` },
  { id: 'fire', label: 'Fire', group: 'weather', blend: 'normal', words: 'flames burning hot bottom', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float up = (reachOut().y - p.y) * 1.15; vec2 q = vec2(p.x * 3.6, p.y * 1.35 + uTime * 1.9); float sway = cloud(q * 0.6 + vec2(0.0, uTime * 0.6)) - 0.5, a = cloud(q + vec2(sway * 2.0, 0.0)), tongue = noise(vec2(p.x * 6.0 + sway * 3.0 * up, uTime * 1.6 + p.y)); float heat = a * 1.25 + 0.62 * tongue - 0.22 - up * (1.30 + 0.5 * tongue);
      vec3 c = vec3(0.95, 0.10, 0.01) * ramp(-0.02, 0.28, heat) * 1.2 + vec3(1.0, 0.40, 0.03) * ramp(0.20, 0.55, heat) * 1.1 + vec3(1.0, 0.72, 0.22) * ramp(0.48, 0.90, heat) * 1.2; float ember = 0.0;
      for (int i = 0; i < 3; i++) { float n = float(i); vec2 k = p * (5.0 + 3.0 * n) + vec2(0.4 * sin(uTime * 2.0 + p.y * 5.0 + n), uTime * (3.0 + n)) + n * 7.0, d = spot(k, 0.7, n); ember += ramp(0.07, 0.0, length(d)) * step(0.66, chance(k, 3.0)) * ramp(1.7, 0.2, up); }
      return light((c + vec3(1.0, 0.45, 0.10) * ember * 2.4) * MUCH);
    }` },
  { id: 'embers', label: 'Embers', group: 'weather', blend: 'screen', colour: '#ff7a2a', words: 'sparks fire floating ash hot', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        float n = float(i), many = 3.0 + 1.6 * n; vec2 q = p * many + vec2(0.7 * noise(vec2(p.y * 3.0 + uTime * 0.8, n * 4.0)) * many * 0.35 - uTime * 0.25, uTime * (1.5 + 0.35 * n)) + n * 15.0, d = turned(chance(q, 2.0) * 3.0 + uTime) * spot(q, 0.6, n);
        float r = 0.03 + 0.05 * chance(q, 3.0), glow = 0.5 + 0.5 * noise(vec2(uTime * 5.0, chance(q, 6.0) * 70.0)), l = length(d * vec2(1.0, 1.7)); sum += (uColour * exp(-l * l * 95.0) * 0.8 + mix(uColour, vec3(1.0, 0.9, 0.6), 0.6) * ramp(r, r * 0.3, l) * 1.7) * glow * step(0.55, chance(q, 5.0));
      }
      return light((sum + uColour * 0.20 * ramp(0.45, 1.1, uv.y) * (0.8 + 0.2 * noise(vec2(uTime * 2.0)))) * MUCH);
    }` },
  { id: 'lightning', label: 'Lightning', group: 'weather', blend: 'screen', colour: '#b9ceff', words: 'thunder storm bolt flash electric halloween', flashing: true, glsl: `
    float bend(float y, float seed) { return (noise(vec2(y * 1.9, seed)) - 0.5) * 0.52 + (noise(vec2(y * 6.0, seed + 3.0)) - 0.5) * 0.17 + (noise(vec2(y * 17.0, seed + 5.0)) - 0.5) * 0.055; }
    float bolt(vec2 p, float x, float seed, float wild) { float at = bend(p.y, seed) * wild, slope = (bend(p.y + 0.012, seed) - bend(p.y - 0.012, seed)) * wild / 0.024; return abs(p.x - x - at) / sqrt(1.0 + slope * slope); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float turn = floor(uTime / 1.5), t = fract(uTime / 1.5) * 1.5, power = exp(-t * 5.0) + 0.85 * step(0.18, t) * exp(-(t - 0.18) * 5.5), x = (rand(vec2(turn, 1.0)) - 0.5) * reachOut().x, seed = turn * 7.0, d = bolt(p, x, seed, 1.0);
      float glow = 0.0075 / (d + 0.0025) + 0.30 * exp(-d * 11.0);
      for (int i = 0; i < 3; i++) { float n = float(i), y = mix(-0.6, 0.35, rand(vec2(turn, n + 3.0))) * reachOut().y, side = rand(vec2(turn, n + 6.0)) > 0.5 ? 1.0 : -1.0, go = p.y - y; float e = bolt(p, x + bend(y, seed) + side * go * 0.7 - bend(y, seed + n + 20.0) * 0.4, seed + n + 20.0, 0.4); glow += step(0.0, go) * ramp(0.46, 0.0, go) * 0.0035 / (e + 0.0022); }
      return light((uColour * glow + ramp(1.6, 3.2, glow) * 1.5 + uColour * 0.40 * exp(-length(p - vec2(x, -reachOut().y)) * 0.8)) * power * 1.5 * MUCH);
    }` },
  { id: 'driftingClouds', label: 'Clouds', group: 'weather', colour: '#ffffff', words: 'sky fluffy dreamy drift', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec2 q = vec2(p.x * 0.95 + uTime * 0.09, p.y * 1.7); float a = cloud(q * 1.5), fine = cloud(q * 4.2 + a), body = a * 0.78 + fine * 0.30, side = ramp(0.10, 1.0, abs(uv.y - 0.5) * 2.0); float shape = ramp(0.44, 0.62, body + 0.20 * side - 0.08), above = cloud((q + vec2(-0.05, -0.12)) * 1.5) * 0.78 + cloud((q + vec2(-0.05, -0.12)) * 4.2 + a) * 0.30;
      float lit = clamp(0.88 + (body - above) * 2.4, 0.55, 1.0); return paint(mix(uColour * vec3(0.66, 0.73, 0.88), uColour, lit), shape * 0.96 * MUCH);
    }` },
  { id: 'feathers', label: 'Feathers', group: 'weather', colour: '#ffffff', words: 'angel wings white falling soft', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 3.6 - 0.55 * n; vec2 q = p * many + vec2(0.45 * sin(uTime * 0.7 + n * 2.0), -uTime * (0.36 + 0.07 * n)) + n * 29.0, d = spot(q, 0.2, n); float s = chance(q, 3.0); d = turned(0.7 * sin(uTime * 0.9 + s * TAU) + s * 5.0) * d; vec2 k = d / (0.32 + 0.08 * s); k.x += 0.22 * k.y * k.y - 0.08;
        float along = clamp(k.y * 0.5 + 0.5, 0.0, 1.0), wide = 0.27 * pow(max(0.0, sin(3.14159 * pow(along, 0.62))), 0.7), barb = noise(vec2((k.y + abs(k.x) * 0.9) * 26.0, s * 40.0 + step(0.0, k.x) * 9.0)); wide *= 0.80 + 0.28 * barb; float leaf = inside(abs(k.x) - wide, 0.035) * step(abs(k.y), 0.97), stem = inside(lineShape(k, vec2(0.0, -0.7), vec2(0.0, 1.22)) - 0.012, 0.015);
        vec3 c = uColour * (0.80 + 0.16 * barb + 0.10 * ramp(0.2, -0.2, k.x)); c = mix(c, uColour * 0.72, stem * 0.7); sum = over(paint(c, max(leaf * 0.95, stem) * step(0.55, chance(q, 7.0))), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'underwater', label: 'Underwater light', group: 'weather', blend: 'screen', colour: '#8fe9ff', words: 'water caustics sea pool ocean blue', glsl: `
    float web(vec2 p) {
      vec2 i = p; float c = 1.0;
      for (int n = 0; n < 5; n++) { float t = uTime * 0.6 * (1.0 - 3.5 / float(n + 1)); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005))); }
      return pow(abs(1.17 - pow(c / 5.0, 1.4)), 8.0);
    }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float lines = web(mod(p * vec2(9.0, 12.0), TAU) - 250.0), rays = noise(vec2((p.x + p.y * 0.35) * 5.0 + uTime * 0.2, uTime * 0.25)) * ramp(0.9, -0.6, p.y);
      return light((uColour * (min(lines, 1.6) * 0.85 + rays * 0.28) + vec3(0.0, 0.10, 0.16)) * MUCH);
    }` },
];
