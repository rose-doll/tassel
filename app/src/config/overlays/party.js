export const PARTY = [
  { id: 'confetti', label: 'Confetti', group: 'party', words: 'birthday celebrate colourful falling', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 5; i++) {
        float n = float(i), many = 7.6 - 1.1 * n; vec2 q = p * many + vec2(0.4 * sin(uTime * 0.8 + n * 2.0), -uTime * (1.7 + 0.15 * n)) + n * 17.0, d = spot(q, 0.55, n); float s = chance(q, 2.0), flip = sin(uTime * (3.0 + 4.0 * s) + s * 40.0); d = turned(s * TAU + uTime * (s - 0.5) * 3.0) * d; d.y /= 0.18 + 0.82 * abs(flip); float kind = chance(q, 4.0), shape = kind < 0.55 ? boxShape(d, vec2(0.125, 0.075), 0.01) : kind < 0.8 ? length(d) - 0.085 : abs(d.y - 0.05 * sin(d.x * 26.0)) - 0.022 + step(0.20, abs(d.x));
        float pick = floor(chance(q, 6.0) * 6.0); vec3 c = pick < 1.0 ? vec3(0.98, 0.29, 0.38) : pick < 2.0 ? vec3(1.0, 0.76, 0.22) : pick < 3.0 ? vec3(0.24, 0.72, 0.98) : pick < 4.0 ? vec3(0.34, 0.83, 0.55) : pick < 5.0 ? vec3(0.72, 0.44, 0.98) : vec3(1.0, 0.56, 0.80); c *= flip > 0.0 ? 1.0 : 0.72; sum = over(paint(c, inside(shape, many / shortSide() * 1.4) * step(0.48, chance(q, 8.0))), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'floatingHearts', label: 'Floating hearts', group: 'party', colour: '#ff5b80', words: 'love cute valentine pink red', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 4.9 - 0.8 * n; vec2 q = p * many + vec2(0.35 * sin(uTime * 0.9 + n * 2.0 + p.y * 2.0), uTime * (0.72 + 0.14 * n)) + n * 19.0, d = spot(q, 0.35, n); float s = chance(q, 2.0), size = 0.30 + 0.20 * s; d = turned(0.35 * sin(uTime * 1.4 + s * TAU)) * d; float shape = heartShape(d, size), soft = many / shortSide() * 1.4; vec3 c = mix(uColour * 0.86, mix(uColour, vec3(1.0), 0.38), ramp(size * 0.45, -size * 0.45, d.y + d.x * 0.4)); vec2 g = turned(-0.6) * (d - vec2(-0.24, -0.20) * size); c = mix(c, vec3(1.0), 0.75 * ramp(1.0, 0.5, length(g / (size * vec2(0.13, 0.065))))); sum = over(paint(c, inside(shape, soft) * step(0.55, chance(q, 5.0)) * 0.97), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'heartBurst', label: 'Heart burst', group: 'party', colour: '#ff4f79', words: 'love like pop explode', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float turn = floor(uTime / 1.5), t = fract(uTime / 1.5); vec4 sum = vec4(0.0);
      for (int i = 0; i < 26; i++) { float n = float(i), a = n * 2.39996 + turn, pace = 0.30 + 0.70 * rand(vec2(n, turn)), go = 1.0 - pow(1.0 - t, 3.0); vec2 at = vec2(cos(a), sin(a)) * pace * go * 0.95 + vec2(0.0, 0.32 * t * t); float size = (0.055 + 0.10 * rand(vec2(n, 4.0))) * ramp(0.0, 0.12, t) * ramp(1.0, 0.62, t); vec2 d = turned(0.6 * sin(n * 7.0 + t * 4.0)) * (p - at); vec3 c = mix(uColour, vec3(1.0), 0.55 * rand(vec2(n, 6.0))) * (1.0 - 0.18 * ramp(-size * 0.3, size * 0.5, d.y)); if (size > 0.002) sum = over(paint(c, inside(heartShape(d, size))), sum); }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'bouncyStars', label: 'Cute stars', group: 'party', colour: '#ffd65a', words: 'yellow kawaii rounded floating star', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 3; i++) {
        float n = float(i), many = 4.0 - 0.75 * n; vec2 q = p * many + n * 23.0 + vec2(uTime * 0.12 * (n - 1.0), uTime * 0.10), d = spot(q, 0.35, n); float s = chance(q, 2.0), pop = 0.82 + 0.18 * sin(uTime * 3.4 + s * TAU), size = (0.17 + 0.09 * s) * pop, soft = many / shortSide() * 1.4; d = turned(0.4 * sin(uTime * 1.7 + s * TAU) + s) * d; float shape = starShape(d, size, 5.0, 0.56) - 0.035; vec3 c = mix(uColour * vec3(1.0, 0.90, 0.84), mix(uColour, vec3(1.0), 0.45), ramp(0.12, -0.16, d.y)); float on = step(0.52, chance(q, 5.0)); sum = over(paint(vec3(1.0), inside(shape - 0.026, soft) * on), sum); sum = over(paint(c, inside(shape, soft) * on), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'bubbles', label: 'Bubbles', group: 'party', words: 'soap water float rainbow', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 4.4 - 0.8 * n; vec2 q = p * many + vec2(0.28 * sin(uTime * 0.9 + n * 2.0 + p.y * 3.0), uTime * (0.42 + 0.10 * n)) + n * 27.0, d = spot(q, 0.25, n); float s = chance(q, 2.0), r = 0.14 + 0.20 * s; d *= 1.0 + 0.03 * vec2(sin(uTime * 3.0 + s * 9.0), -sin(uTime * 3.0 + s * 9.0)); vec2 k = d / r; float far = length(k), body = inside(length(d) - r, many / shortSide() * 1.4), rim = pow(min(far, 1.0), 6.0); vec3 film = 0.45 + 0.55 * rainbow(fract(atan(k.y, k.x) / TAU * 1.5 + far * 0.7 + uTime * 0.10 + s));
        float shine = ramp(0.26, 0.08, length((k - vec2(-0.45, -0.48)) * vec2(1.0, 1.3))) + 0.5 * ramp(0.13, 0.04, length(k - vec2(0.45, 0.50))); sum = over(paint(mix(film, vec3(1.0), clamp(shine + 0.35 * rim, 0.0, 1.0)), body * (0.07 + 0.62 * rim + shine) * step(0.5, chance(q, 5.0))), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'balloons', label: 'Balloons', group: 'party', words: 'birthday float colourful celebrate', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 2.9 - 0.42 * n; vec2 q = vec2(p.x * many * 1.25 + n * 7.0, p.y * many * 0.62 + uTime * (0.20 + 0.03 * n) + n * 3.7), cell = floor(q), d = fract(q) - vec2(0.5, 0.36) - (rand2(cell + n) - 0.5) * vec2(0.30, 0.22); d /= vec2(1.25, 0.62); d.x += 0.035 * sin(uTime * 1.3 + rand(cell) * 9.0 + d.y * 2.0); vec2 k = d / (0.19 + 0.05 * rand(cell + 2.0)); k.y *= 0.86 - 0.05 * k.y; float body = length(k) - 1.0, soft = many / shortSide() * 6.0, on = step(0.50, rand(cell + 5.0)), pick = rand(cell + 7.0); vec3 c = mix(rainbow(pick), vec3(1.0, 0.45, 0.50), 0.30) * 0.92 + 0.06;
        float string = inside(abs(d.x - 0.020 * sin(d.y * 13.0 + uTime * 2.0)) - 0.0035, 0.004) * step(0.20, d.y) * step(d.y, 0.78), knot = inside(max(abs(k.x) - 0.35 * (k.y - 0.92), abs(k.y - 1.06) - 0.10), 0.03); float lit = 0.72 + 0.40 * ramp(1.2, -0.6, length(k - vec2(-0.35, -0.40))); vec3 tone = c * lit + 0.75 * ramp(0.24, 0.05, length((turned(-0.5) * (k - vec2(-0.42, -0.45))) * vec2(1.0, 1.9))); sum = over(paint(vec3(0.92), string * 0.75 * on), sum); sum = over(paint(c * 0.70, knot * on), sum); sum = over(paint(tone, inside(body, soft) * 0.95 * on), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'musicNotes', label: 'Music notes', group: 'party', colour: '#ffffff', words: 'song sing sound melody', glsl: `
    float note(vec2 p, float pair) {
      vec2 head = turned(0.35) * (p - vec2(-0.09, 0.26)); float d = length(head * vec2(0.72, 1.0)) - 0.082; d = min(d, boxShape(p - vec2(0.012, -0.03), vec2(0.014, 0.29), 0.008)); if (pair < 0.5) return min(d, lineShape(p, vec2(0.018, -0.29), vec2(0.17, -0.10)) - 0.030 * (1.0 - clamp(p.x * 3.0, 0.0, 0.8)));
      head = turned(0.35) * (p - vec2(0.20, 0.20)); d = min(d, length(head * vec2(0.72, 1.0)) - 0.082); d = min(d, boxShape(p - vec2(0.302, -0.09), vec2(0.014, 0.29), 0.008)); return min(d, max(abs(p.y + 0.30 + (p.x - 0.012) * 0.20) - 0.045, abs(p.x - 0.157) - 0.159));
    }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 3; i++) { float n = float(i), many = 4.3 - 0.8 * n; vec2 q = p * many + vec2(0.40 * sin(uTime * 1.1 + n * 2.0 + p.y * 3.0), uTime * (0.75 + 0.12 * n)) + n * 31.0, d = spot(q, 0.15, n); float s = chance(q, 2.0), on = step(0.58, chance(q, 5.0)), soft = many / shortSide() * 1.4; d = turned(0.25 * sin(uTime * 2.2 + s * TAU)) * d * 1.18; float shape = note(d, step(0.5, chance(q, 4.0))); sum = over(paint(vec3(0.10, 0.08, 0.14), inside(shape - 0.016, soft * 2.5) * on * 0.45), sum); sum = over(paint(uColour, inside(shape, soft) * on), sum); }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'fireworks', label: 'Fireworks', group: 'party', blend: 'screen', words: 'new year explode night celebrate', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), beat = uTime * 0.55 + n * 0.27, turn = floor(beat), t = fract(beat) / 0.55; vec2 at = (rand2(vec2(turn, n)) - vec2(0.5, 0.72)) * vec2(1.5, 1.0) * reachOut(), d = p - at - vec2(0.0, 0.10 * t * t); vec3 tint = 0.20 + 0.80 * rainbow(rand(vec2(turn, n + 4.0))); float a = atan(d.y, d.x) / TAU, far = length(d), size = (0.28 + 0.22 * rand(vec2(turn, n + 2.0))) * (1.0 - exp(-t * 3.4));
        for (int k = 0; k < 3; k++) { float m = float(k), many = 26.0 - 6.0 * m, c = a * many + m * 0.37, cell = floor(c), r = size * (1.0 - 0.27 * m) * (0.88 + 0.16 * rand(vec2(cell, turn + m))), side = (fract(c) - 0.5) / many * TAU * far; float head = exp(-(squared(far - r) + side * side) * 16000.0), tail = step(far, r) * exp(-(r - far) * 22.0) * exp(-side * side * 60000.0); sum += tint * (head * 2.4 + tail * 0.9) * (0.65 + 0.35 * rand(vec2(cell, floor(uTime * 20.0)))) * exp(-t * 1.6) + head * 0.7 * exp(-t * 3.0); }
        sum += tint * 0.0035 / (far * far + 0.004) * exp(-t * 9.0) * 2.0;
      }
      return light(sum * 1.6 * MUCH);
    }` },
  { id: 'streamers', label: 'Streamers', group: 'party', words: 'ribbons birthday colourful curl', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 12; i++) {
        float n = float(i), s = rand(vec2(n, 2.0)), x = (n + 0.5) / 12.0 * 2.0 * reachOut().x - reachOut().x, wave = 0.045 * sin(p.y * (8.0 + 5.0 * s) + uTime * 2.6 + n * 2.0), turn = cos(p.y * (8.0 + 5.0 * s) + uTime * 2.6 + n * 2.0), end = -reachOut().y + (0.55 + 1.05 * s) * reachOut().y * (1.0 + 0.04 * sin(uTime * 1.3 + n)); float d = abs(p.x - x - wave - 0.02 * sin(uTime + n)) - (0.005 + 0.013 * abs(turn)); vec3 c = mix(rainbow(fract(n * 0.382)), vec3(1.0, 0.86, 0.80), 0.28) * (turn > 0.0 ? 1.0 : 0.66); sum = over(paint(c, inside(d) * inside(p.y - end)), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
  { id: 'daisies', label: 'Falling daisies', group: 'party', colour: '#ffffff', words: 'flowers spring cute white', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        float n = float(i), many = 4.7 - 0.8 * n; vec2 q = p * many + vec2(0.3 * sin(uTime * 0.8 + n * 2.0), -uTime * (0.62 + 0.10 * n)) + n * 37.0, d = spot(q, 0.35, n); float s = chance(q, 2.0), soft = many / shortSide() * 1.4; d = turned(uTime * (s - 0.5) * 2.2 + s * TAU) * d / (0.23 + 0.07 * s); float a = atan(d.y, d.x), far = length(d), leaf = abs(fract(a / TAU * 9.0) - 0.5), edge = 0.98 - 1.9 * pow(leaf, 3.2) * 2.0; vec3 c = uColour * (0.80 + 0.20 * ramp(0.2, 0.9, far)) * (1.0 - 0.14 * ramp(0.32, 0.5, leaf)); float heart = far - 0.27; c = mix(c, mix(vec3(0.93, 0.60, 0.10), vec3(1.0, 0.82, 0.25), ramp(0.27, 0.0, length(d + 0.08))) * (0.90 + 0.16 * noise(d * 26.0)), inside(heart, 0.04)); sum = over(paint(c, inside(far - edge, soft * 5.0) * step(0.55, chance(q, 5.0))), sum);
      }
      return sum * min(1.0, MUCH);
    }` },
];
