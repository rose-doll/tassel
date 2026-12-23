export const SPARKLE = [
  { id: 'butterflies', label: 'Butterflies', group: 'sparkle', colour: '#6fb8ff', words: 'butterfly wings fairy spring magic cute blue', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 3.3 - 0.5 * n; vec2 q = p * many + vec2(0.5 * sin(uTime * 0.6 + n * 2.0) + uTime * 0.14 * (mod(n, 2.0) * 2.0 - 1.0), uTime * (0.22 + 0.06 * n) + 0.12 * sin(uTime * 2.6 + n)) + n * 23.0, d = spot(q, 0.3, n);
        float s = chance(q, 3.0), flap = 0.25 + 0.75 * abs(sin(uTime * (4.5 + 2.0 * s) + s * TAU)); vec2 k = turned((s - 0.5) * 1.6 + 0.2 * sin(uTime + s * 9.0)) * d / (0.18 + 0.08 * s), w = vec2(abs(k.x) / flap, k.y);
        float upper = length(turned(-0.65) * (w - vec2(0.50, -0.36)) / vec2(0.60, 0.38)) - 1.0, lower = length(turned(0.60) * (w - vec2(0.34, 0.38)) / vec2(0.42, 0.29)) - 1.0, wing = min(upper, lower), rim = ramp(-0.34, -0.12, wing), vein = ramp(0.05, 0.0, abs(sin(atan(w.y + 0.05, w.x) * 7.0))) * ramp(0.1, 0.5, length(w));
        float ink = min(lineShape(k, vec2(0.0, -0.30), vec2(0.0, 0.42)) - 0.055, lineShape(vec2(abs(k.x), k.y), vec2(0.02, -0.32), vec2(0.20, -0.72)) - 0.020), body = inside(ink, 0.03), fill = inside(wing, 0.07);
        vec3 c = mix(mix(uColour, vec3(1.0), 0.65 * ramp(0.75, 0.05, length(w))), uColour * 0.16, max(rim, 0.45 * vein)); c += 0.75 * inside(length(vec2(fract(atan(w.y, w.x) * 3.2) - 0.5, (wing + 0.13) * 3.0)) - 0.16, 0.08) * rim; c *= 0.72 + 0.28 * flap;
        sum = over(paint(mix(c, vec3(0.09, 0.06, 0.09), body), max(fill * 0.96, body) * step(0.60, chance(q, 7.0))), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'sparkleStars', label: 'Star sparkles', group: 'sparkle', blend: 'screen', colour: '#fff3d0', words: 'twinkle shine glitter bling', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float n = float(i); vec2 q = p * (2.3 + 1.6 * n) + n * 13.0; float beat = uTime * (0.7 + 0.3 * n) + chance(q, 1.0) * 9.0, life = fract(beat);
        vec2 cell = floor(q), d = fract(q) - 0.5 - (rand2(cell + floor(beat)) - 0.5) * 0.4; float size = sin(life * 3.14159) * (0.16 + 0.22 * rand(cell + floor(beat) * 3.0));
        sum += twinkle(d, size + 0.001) * step(0.45, rand(cell + floor(beat) * 5.0)) * step(0.01, size);
      }
      return light((uColour * sum + sum * sum * 0.5) * 1.5 * MUCH);
    }` },
  { id: 'glitterFall', label: 'Falling glitter', group: 'sparkle', blend: 'screen', colour: '#ffcf6b', words: 'gold shimmer shine', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        float n = float(i); vec2 q = p * (7.0 + 4.5 * n) + vec2(sin(uTime * 0.5 + n) * 0.5 + n * 9.0, -uTime * (2.4 - 0.2 * n)); float turn = uTime * (2.0 + 5.0 * chance(q, 2.0)) + chance(q, 3.0) * TAU;
        vec2 d = turned(turn * 0.4) * spot(q, 0.6, n); float flake = inside(max(abs(d.x), abs(d.y)) - 0.05 - 0.07 * chance(q, 5.0), 0.05), shine = pow(max(0.0, sin(turn)), 6.0);
        sum += (uColour * (0.18 + 1.5 * shine) + shine * shine) * flake * step(0.5, chance(q, 7.0));
      }
      return light(sum * 1.2 * MUCH);
    }` },
  { id: 'glitterEdge', label: 'Glitter border', group: 'sparkle', blend: 'screen', colour: '#ffb3d9', words: 'frame pink shiny edge', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), rim = min(uv, 1.0 - uv) * uRes / shortSide(); float near = min(rim.x, rim.y), thick = exp(-near * 13.0); vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i); vec2 q = p * (24.0 + 15.0 * n) + n * 5.0, d = spot(q, 0.5, n); float shine = pow(0.5 + 0.5 * sin(uTime * (1.5 + 3.0 * chance(q, 2.0)) + chance(q, 3.0) * TAU), 5.0);
        sum += (uColour + shine * 0.9) * inside(length(d) - 0.12 - 0.2 * chance(q, 4.0), 0.08) * step(chance(q, 6.0), thick * 1.3) * (0.3 + 1.3 * shine);
      }
      vec2 q = p * 6.0, d = spot(q, 0.6, 40.0); sum += twinkle(d, 0.42 * max(0.02, sin(uTime * 1.6 + chance(q, 9.0) * TAU))) * step(chance(q, 5.0), thick * 1.6) * 1.5;
      return light((sum + uColour * thick * 0.12) * 1.1 * MUCH);
    }` },
  { id: 'bigGlitter', label: 'Glitter sheet', group: 'sparkle', blend: 'screen', colour: '#e9c8ff', words: 'sequins shine full shimmer sparkly', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 3; i++) {
        float n = float(i); vec2 q = turned(0.5 * n) * p * (42.0 - 9.0 * n) + n * 7.0, d = spot(q, 0.35, n); float six = max(abs(d.x) * 0.866 + abs(d.y) * 0.5, abs(d.y));
        float shine = pow(0.5 + 0.5 * sin(uTime * 1.4 + chance(q, 3.0) * TAU + dot(p, vec2(5.0, 8.0)) * 1.2), 9.0); sum += mix(uColour, 0.4 + 0.6 * rainbow(chance(q, 5.0)), 0.35) * inside(six - 0.36, 0.06) * (0.05 + 1.7 * shine);
      }
      return light(sum * 0.9 * MUCH);
    }` },
  { id: 'fairyDust', label: 'Fairy dust', group: 'sparkle', blend: 'screen', colour: '#ffe28a', words: 'magic trail pixie wand swirl', glsl: `
    vec2 path(float t) { return reachOut() * vec2(0.85 * sin(t * 1.1), 0.75 * sin(t * 1.7 + 0.8)); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 40; i++) {
        float born = floor(uTime * 20.0) - float(i), age = uTime * 20.0 - born, old = age / 40.0; vec2 seed = rand2(vec2(mod(born, 997.0), 3.0)) - 0.5;
        vec2 at = path(born / 20.0) + seed * (0.03 + 0.24 * old) + vec2(0.0, 0.18 * old * old), d = p - at; float blink = 0.60 + 0.40 * sin(uTime * 14.0 + born);
        sum += (uColour * 0.00020 / (dot(d, d) + 0.00005) + twinkle(d, 0.05 * (1.0 - old) + 0.004) * step(0.7, rand(vec2(mod(born, 997.0), 8.0)))) * (1.0 - old) * blink;
      }
      vec2 head = p - path(uTime); sum += (uColour + 0.4) * 0.0011 / (dot(head, head) + 0.0006);
      return light(sum * 0.9 * MUCH);
    }` },
  { id: 'fireflies', label: 'Fireflies', group: 'sparkle', blend: 'screen', colour: '#d8ff7a', words: 'night forest glow bugs summer', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 26; i++) {
        float n = float(i); vec2 seed = rand2(vec2(n, 7.0)), at = (seed - 0.5) * 2.1 * reachOut() + 0.16 * vec2(sin(uTime * (0.3 + seed.x * 0.5) + n * 3.0) + 0.4 * sin(uTime * 1.3 + n), cos(uTime * (0.25 + seed.y * 0.5) + n * 5.0));
        vec2 d = p - at; float far = 0.4 + 0.6 * rand(vec2(n, 2.0)), blink = squared(0.5 + 0.5 * sin(uTime * (0.8 + seed.y) + n * 2.1));
        sum += (uColour * 0.00055 * far / (dot(d, d) + 0.0002) + uColour * 0.18 * exp(-dot(d, d) * 260.0 / far)) * blink;
      }
      return light(sum * 1.1 * MUCH);
    }` },
  { id: 'goldDust', label: 'Gold dust', group: 'sparkle', blend: 'screen', colour: '#ffbf5c', words: 'floating particles warm cinematic rise', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        float n = float(i); vec2 drift = vec2(noise(vec2(uTime * 0.2, n * 5.0)) * 1.5, uTime * (0.10 + 0.07 * n)), q = p * (3.0 + 2.6 * n) + drift * (2.0 + n) + n * 21.0, d = spot(q, 0.7, n);
        float blur = 0.038 + 0.10 * step(0.62, chance(q, 2.0)), blink = 0.35 + 0.65 * noise(vec2(uTime * 1.6, chance(q, 3.0) * 90.0)); sum += uColour * ramp(blur, blur * 0.2, length(d)) * blink * step(0.25, chance(q, 5.0)) * (blur < 0.06 ? 3.2 : 0.75);
      }
      return light(sum * 1.6 * MUCH);
    }` },
  { id: 'starField', label: 'Night stars', group: 'sparkle', blend: 'screen', words: 'sky space galaxy twinkle', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = turned(uTime * 0.01) * centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i); vec2 q = p * (9.0 + 9.0 * n) + n * 31.0, d = spot(q, 0.7, n); float bright = pow(chance(q, 2.0), 7.0 - n), blink = 0.6 + 0.4 * sin(uTime * (1.0 + 3.0 * chance(q, 4.0)) + chance(q, 5.0) * TAU);
        vec3 tint = mix(vec3(0.65, 0.78, 1.0), vec3(1.0, 0.86, 0.68), chance(q, 6.0)); sum += tint * bright * blink * (0.0060 / (dot(d, d) + 0.0022) * ramp(0.3, 0.0, length(d)) + 1.5 * twinkle(d, 0.42) * step(0.45, bright));
      }
      return light(sum * 1.5 * MUCH);
    }` },
  { id: 'galaxy', label: 'Galaxy', group: 'sparkle', blend: 'screen', words: 'space nebula purple blue stars cosmic', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = turned(0.4 + uTime * 0.02) * centred(uv); vec2 bend = vec2(cloud(p * 1.6 + uTime * 0.05), cloud(p * 1.6 + 8.0 - uTime * 0.04)); float a = cloud(p * 1.8 + bend * 2.2), b = cloud(p * 2.6 - bend * 1.7 + 5.0), band = exp(-p.y * p.y * 3.2);
      vec3 c = vec3(0.32, 0.14, 0.95) * ramp(0.36, 0.78, a) + vec3(1.0, 0.20, 0.62) * ramp(0.48, 0.82, b) * 0.9 + vec3(0.10, 0.62, 1.0) * ramp(0.52, 0.85, a * b * 2.2); c *= 0.20 + 0.75 * band;
      for (int i = 0; i < 3; i++) { float n = float(i); vec2 q = p * (14.0 + 12.0 * n) + n * 9.0, d = spot(q, 0.7, n); c += pow(chance(q, 2.0), 8.0) * 0.004 / (dot(d, d) + 0.002) * ramp(0.35, 0.0, length(d)) * (0.6 + 0.4 * sin(uTime * 2.0 + chance(q, 3.0) * TAU)); }
      return light(c * 0.95 * MUCH);
    }` },
  { id: 'shootingStars', label: 'Shooting stars', group: 'sparkle', blend: 'screen', colour: '#cfe4ff', words: 'meteor wish night sky falling', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), way = normalize(vec2(-1.0, 0.62)); vec3 sum = vec3(0.0);
      for (int i = 0; i < 6; i++) {
        float n = float(i), beat = uTime * (0.34 + 0.05 * n) + n * 0.37, life = fract(beat); vec2 from = (rand2(vec2(floor(beat), n)) - vec2(0.15, 0.85)) * 2.0 * reachOut(), at = from + way * life * 2.6;
        vec2 d = p - at; float back = -dot(d, way), aside = abs(dot(d, vec2(-way.y, way.x))), tail = step(0.0, back) * exp(-back * 4.2) * exp(-aside * aside / (0.000012 + 0.00004 * exp(-back * 5.0)));
        sum += (uColour * tail * 1.5 + 0.00022 / (dot(d, d) + 0.00008) + uColour * twinkle(d, 0.07)) * ramp(0.0, 0.08, life) * ramp(0.75, 0.4, life);
      }
      return light(sum * 1.2 * MUCH);
    }` },
  { id: 'magicCircle', label: 'Magic ring', group: 'sparkle', blend: 'screen', colour: '#9fe3ff', words: 'spell circle glow swirl portal anime', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float far = length(p), a = atan(p.y, p.x), glow = 0.0; float swirl = noise(vec2(a * 3.0 + uTime * 2.0, far * 14.0 - uTime * 1.5));
      glow += exp(-abs(far - 0.36 - 0.012 * swirl) * 70.0) + 0.5 * exp(-abs(far - 0.30) * 220.0) + 0.35 * exp(-abs(far - 0.42) * 320.0);
      for (int i = 0; i < 40; i++) { float n = float(i), at = n / 40.0 * TAU + uTime * (0.5 + 0.7 * rand(vec2(n, 1.0))), away = 0.36 + 0.10 * (fract(uTime * 0.5 + rand(vec2(n, 2.0))) - 0.3); vec2 d = p - away * vec2(cos(at), sin(at)); glow += 0.00010 / (dot(d, d) + 0.00004) * (1.0 - fract(uTime * 0.5 + rand(vec2(n, 2.0)))); }
      return light((uColour * glow * 1.4 + glow * glow * 0.15) * MUCH);
    }` },
];
