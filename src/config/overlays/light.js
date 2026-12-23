export const LIGHT = [
  { id: 'warmLeak', label: 'Warm leak', group: 'light', blend: 'screen', words: 'light leak orange film sun burn glow', glsl: `
    vec4 overlay(vec2 uv) {
      float t = uTime * 0.35, a = cloud(vec2(uv.x * 1.7 - t, uv.y * 0.9 + t * 0.6)), b = cloud(vec2(uv.x * 0.8 + t * 0.5, uv.y * 2.2 - t));
      float left = ramp(0.62, -0.1, uv.x + 0.22 * sin(t * 1.7) + 0.5 * (a - 0.5));
      float right = ramp(0.55, 1.15, uv.x + 0.2 * sin(t * 1.1 + 2.0) + 0.6 * (b - 0.5));
      float glow = left * left + 0.8 * right * right;
      vec3 c = mix(vec3(1.0, 0.16, 0.03), vec3(1.0, 0.72, 0.28), ramp(0.1, 0.9, glow)) * glow * (0.7 + b);
      return light(c * 1.05 * MUCH);
    }` },
  { id: 'pinkLeak', label: 'Pink leak', group: 'light', blend: 'screen', words: 'light leak purple dreamy film glow', glsl: `
    vec4 overlay(vec2 uv) {
      float t = uTime * 0.3, a = cloud(uv * vec2(1.2, 1.6) + vec2(t, -t * 0.7)), b = cloud(uv * 1.4 + vec2(-t * 0.8, 9.0));
      float top = ramp(0.75, -0.15, uv.y + 0.55 * (a - 0.45) + 0.12 * sin(t * 2.0));
      float low = ramp(0.6, 1.2, uv.y + uv.x * 0.4 + 0.6 * (b - 0.6));
      vec3 c = vec3(1.0, 0.2, 0.55) * top * top + vec3(0.42, 0.2, 1.0) * low * (0.6 + a) + vec3(1.0, 0.7, 0.6) * pow(top, 5.0);
      return light(c * 1.4 * MUCH);
    }` },
  { id: 'leakSweep', label: 'Leak sweep', group: 'light', blend: 'screen', words: 'light leak pass across transition flash film', glsl: `
    vec4 overlay(vec2 uv) {
      float turn = fract(uTime * 0.45), at = mix(-0.7, 1.7, turn), a = cloud(vec2(uv.y * 1.8, uTime * 0.6)), b = cloud(uv * 3.0 + uTime * 0.4);
      float d = uv.x - at - (a - 0.5) * 0.5 - (uv.y - 0.5) * 0.25;
      float core = exp(-d * d * 26.0), wide = exp(-d * d * 5.0);
      vec3 c = vec3(1.0, 0.25, 0.05) * wide * (0.5 + b) + vec3(1.0, 0.75, 0.4) * core * 1.6;
      return light(c * 1.5 * MUCH);
    }` },
  { id: 'prism', label: 'Prism light', group: 'light', blend: 'screen', words: 'rainbow crystal light leak colours reflection', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = turned(-0.55 + 0.08 * sin(uTime * 0.5)) * centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float n = float(i), y = p.y - (n - 1.0) * 0.42 + 0.12 * sin(uTime * (0.35 + 0.1 * n) + n * 2.0) + 0.05 * (cloud(p * 1.5 + n) - 0.5);
        float wide = 0.09 + 0.05 * rand(vec2(n, 3.0)), h = clamp(y / wide * 0.5 + 0.5, 0.0, 1.0);
        float band = ramp(0.0, 0.25, h) * ramp(1.0, 0.75, h), fade = 0.45 + 0.55 * noise(vec2(p.x * 1.6 + uTime * 0.25 + n * 7.0, n));
        sum += rainbow(h * 0.82) * band * fade * fade;
      }
      return light(sum * 0.95 * MUCH);
    }` },
  { id: 'sunRays', label: 'Sun rays', group: 'light', blend: 'screen', colour: '#ffdf9e', words: 'god rays sunshine beams light morning', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = (uv - vec2(0.12, -0.12)) * uRes / shortSide(); float a = atan(p.y, p.x), far = length(p);
      float rays = noise(vec2(a * 9.0 + uTime * 0.16, uTime * 0.2)) * 0.6 + noise(vec2(a * 23.0 - uTime * 0.22, 4.0)) * 0.4;
      rays = ramp(0.35, 0.95, rays) * exp(-far * 0.75);
      return light(uColour * (rays * 1.9 + 0.55 * exp(-far * 2.6)) * MUCH);
    }` },
  { id: 'lensFlare', label: 'Lens flare', group: 'light', blend: 'screen', colour: '#ffc98a', words: 'sun camera light circles jj', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), sun = reachOut() * vec2(-0.55 + 0.35 * sin(uTime * 0.4), -0.5 + 0.1 * cos(uTime * 0.5)), q = p - sun;
      float far = length(q), a = atan(q.y, q.x); vec3 c = uColour * (0.05 / (far * far * 4.0 + 0.035) + 0.5 * exp(-far * 9.0) * (0.6 + 0.4 * noise(vec2(a * 12.0, uTime * 0.6))));
      c += uColour * 0.5 * exp(-abs(q.y) * 70.0) * exp(-abs(q.x) * 1.6);
      for (int i = 0; i < 6; i++) {
        float n = float(i), size = 0.035 + 0.11 * rand(vec2(n, 2.0)); vec2 at = sun * (0.55 - n * 0.42);
        float d = length(p - at); vec3 tint = mix(uColour, rainbow(0.1 + n * 0.16), 0.55);
        c += tint * (0.20 * ramp(size, size * 0.86, d) + 0.34 * ramp(0.012, 0.0, abs(d - size * 0.93)));
      }
      float ring = length(p + sun * 0.9); c += rainbow(clamp((ring - 0.5) * 7.0, 0.0, 0.8)) * 0.20 * ramp(0.06, 0.0, abs(ring - 0.56));
      return light(c * 1.1 * MUCH);
    }` },
  { id: 'softBokeh', label: 'Soft lights', group: 'light', blend: 'screen', colour: '#ffd39a', words: 'bokeh blur circles gold dreamy night', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 2.0 + n * 0.8; vec2 q = p * many + vec2(uTime * 0.05 * (n - 1.5), uTime * (0.05 + 0.03 * n)) + n * 11.0;
        vec2 d = spot(q, 0.45, n); float r = 0.14 + 0.13 * chance(q, 3.0 + n), l = length(d);
        float pulse = 0.35 + 0.65 * squared(0.5 + 0.5 * sin(uTime * (0.5 + chance(q, 5.0)) + chance(q, 6.0) * TAU));
        float disc = ramp(r, r * 0.88, l) * (0.55 + 0.75 * ramp(r * 0.45, r * 0.95, l));
        sum += mix(uColour, vec3(1.0, 0.55, 0.45), chance(q, 8.0) * 0.5) * disc * pulse * step(0.35, chance(q, 9.0));
      }
      return light(sum * 0.5 * MUCH);
    }` },
  { id: 'cityBokeh', label: 'City lights', group: 'light', blend: 'screen', words: 'bokeh night neon street colourful circles', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 2.4 + n; vec2 q = p * many + vec2(uTime * (0.10 - 0.05 * n), n * 5.0);
        vec2 d = spot(q, 0.5, n + 20.0); float r = 0.12 + 0.12 * chance(q, 23.0), six = max(abs(d.x) * 0.866 + abs(d.y) * 0.5, abs(d.y));
        float disc = ramp(r, r * 0.9, six) * (0.6 + 0.6 * ramp(r * 0.5, r, six));
        vec3 tint = 0.25 + 0.75 * rainbow(chance(q, 31.0)); float low = ramp(-0.7, 0.5, p.y);
        sum += tint * disc * step(0.45, chance(q, 27.0)) * (0.5 + 0.5 * noise(vec2(uTime * 1.2, chance(q, 5.0) * 40.0))) * (0.35 + 0.65 * low);
      }
      return light(sum * 0.6 * MUCH);
    }` },
  { id: 'windowLight', label: 'Window light', group: 'light', blend: 'multiply', words: 'shadow blinds sunset room aesthetic', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = turned(0.32) * centred(uv); p.x += p.y * 0.35 + 0.02 * sin(uTime * 0.5); vec2 q = p / vec2(0.62, 0.8);
      float soft = 0.05, pane = 1.0;
      vec2 frame = abs(q); pane *= ramp(1.0 + soft, 1.0 - soft, max(frame.x, frame.y));
      vec2 cell = abs(fract(q * vec2(1.0, 1.5) + vec2(0.0, 0.25)) - 0.5); pane *= ramp(0.5, 0.5 - soft * 1.3, max(cell.x, cell.y) + 0.02);
      float leaves = ramp(0.42, 0.62, cloud(p * 3.2 + vec2(0.12 * sin(uTime * 0.7), 0.08 * cos(uTime * 0.9)))); pane *= mix(1.0, 0.55, leaves * ramp(-0.4, 0.6, -p.x));
      vec3 dark = mix(vec3(1.0), vec3(0.36, 0.33, 0.46), min(MUCH, 1.6) * 0.62), warm = mix(vec3(1.0), vec3(1.0, 0.92, 0.76), min(MUCH, 1.0));
      return vec4(mix(dark, warm, pane), 1.0);
    }` },
  { id: 'leafShadow', label: 'Leaf shadows', group: 'light', blend: 'multiply', words: 'trees dappled summer shade palm', glsl: `
    float leaf(vec2 q, float size) { q /= size; float along = clamp(q.x * 0.5 + 0.5, 0.0, 1.0), wide = 0.34 * sin(3.14159 * pow(along, 0.8)); return ramp(0.10, -0.16, abs(q.y) - wide) * ramp(1.12, 0.92, abs(q.x)); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float shade = 0.0;
      for (int i = 0; i < 5; i++) {
        float n = float(i), side = mod(n, 2.0) * 2.0 - 1.0, sway = 0.05 * sin(uTime * (0.7 + 0.13 * n) + n * 2.0); vec2 root = reachOut() * vec2(side * 1.12, -1.0 + 0.47 * n), q = turned(-side * (0.55 + 0.25 * rand(vec2(n, 2.0))) + sway) * (p - root); q.x *= -side; float stem = 0.05 * sin(q.x * 3.0); q.y -= stem; shade = max(shade, ramp(0.012, 0.002, abs(q.y)) * step(0.0, q.x) * step(q.x, 1.05) * 0.8);
        for (int k = 0; k < 5; k++) { float m = float(k), at = 0.16 + 0.20 * m, turn = 0.05 * sin(uTime * 1.3 + m + n * 3.0); vec2 up = q - vec2(at, 0.0), low = q - vec2(at + 0.09, 0.0); up = turned(0.85 + turn) * up; low = turned(-0.85 + turn) * low; float size = 0.155 - 0.018 * m; shade = max(shade, max(leaf(up - vec2(size, 0.0), size), leaf(low - vec2(size, 0.0), size))); }
      }
      return vec4(mix(vec3(1.0, 0.98, 0.92), vec3(0.34, 0.40, 0.42), clamp(shade * 0.70 * MUCH, 0.0, 0.95)), 1.0);
    }` },
  { id: 'spotlight', label: 'Spotlight', group: 'light', blend: 'multiply', words: 'stage focus dark circle beam', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv) - vec2(0.10 * sin(uTime * 0.6), 0.08); float oval = length(p * vec2(1.0, 0.82));
      float cone = ramp(0.06, 0.0, abs(p.x) - 0.14 - 0.22 * clamp((p.y + reachOut().y) * 0.6, 0.0, 1.0)) * ramp(0.4, -0.2, p.y) * 0.35;
      float lit = max(ramp(0.52, 0.30, oval), cone);
      return vec4(vec3(mix(1.0 - 0.46 * min(MUCH, 2.0), 1.0, lit)) * mix(vec3(0.92, 0.94, 1.0), vec3(1.0, 0.98, 0.93), lit), 1.0);
    }` },
  { id: 'northernLights', label: 'Northern lights', group: 'light', blend: 'screen', words: 'aurora sky green purple night curtain', glsl: `
    vec4 overlay(vec2 uv) {
      vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), x = uv.x * (1.4 + 0.3 * n) + n * 3.0, line = 0.24 + 0.11 * n + 0.13 * (noise(vec2(x * 1.4 + uTime * 0.12, uTime * 0.10 + n)) - 0.5) * 2.0;
        float up = line - uv.y, glow = ramp(-0.02, 0.012, up) * exp(-max(up, 0.0) * (6.5 - n)), folds = 0.35 + 0.65 * noise(vec2(x * 18.0 + uTime * 0.7, n));
        sum += mix(vec3(0.10, 1.0, 0.55), vec3(0.55, 0.25, 1.0), clamp(up * 3.6 + 0.12 * n, 0.0, 1.0)) * glow * folds;
      }
      return light(sum * 1.1 * MUCH);
    }` },
  { id: 'streaks', label: 'Light streaks', group: 'light', blend: 'screen', colour: '#7fb8ff', words: 'anamorphic flare lines horizontal lens blue cinematic', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        float n = float(i), y = (rand(vec2(n, 2.0)) - 0.5) * 2.0 * reachOut().y * 0.9, x = reachOut().x * 1.5 * sin(uTime * (0.25 + 0.12 * n) + n * 2.4);
        vec2 d = p - vec2(x, y); float pulse = 0.4 + 0.6 * noise(vec2(uTime * 1.4, n * 9.0));
        sum += (uColour * 1.5 * exp(-abs(d.y) * 90.0) * exp(-abs(d.x) * 1.5) + 0.8 * exp(-abs(d.y) * 330.0 - abs(d.x) * 7.0) + uColour * 0.35 * exp(-dot(d, d) * 90.0)) * pulse;
      }
      return light(sum * 1.3 * MUCH);
    }` },
  { id: 'discoLights', label: 'Disco lights', group: 'light', blend: 'screen', words: 'party club dots mirror ball dance', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv) + vec2(0.0, reachOut().y * 0.8); float far = length(p), a = atan(p.x, p.y) + uTime * 0.25;
      vec2 q = vec2(a * 9.0, log(far + 0.25) * 9.0); vec2 d = fract(q) - 0.5; float dotted = ramp(0.34, 0.16, length(d * vec2(1.0, 1.25)));
      vec3 tint = 0.2 + 0.8 * rainbow(chance(q, 3.0)); float on = 0.35 + 0.65 * step(0.4, rand(floor(q) + floor(uTime * 2.0)));
      return light(tint * dotted * on * ramp(0.1, 0.5, far) * 0.85 * MUCH);
    }` },
];
