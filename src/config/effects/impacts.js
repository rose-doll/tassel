const EDGES = `
    float edge(vec2 uv, float reach) {
      vec2 s = reach * min(uRes.x, uRes.y) / uRes; float a = luma(tex(uv + vec2(-s.x, -s.y)).rgb), b = luma(tex(uv + vec2(0.0, -s.y)).rgb), c = luma(tex(uv + vec2(s.x, -s.y)).rgb), d = luma(tex(uv + vec2(-s.x, 0.0)).rgb), f = luma(tex(uv + vec2(s.x, 0.0)).rgb), g = luma(tex(uv + vec2(-s.x, s.y)).rgb), h = luma(tex(uv + vec2(0.0, s.y)).rgb), i = luma(tex(uv + s).rgb);
      return length(vec2(c + 2.0 * f + i - a - 2.0 * d - g, g + 2.0 * h + i - a - 2.0 * b - c));
    }`;

export const IMPACTS = [
  { id: 'negativeFlash', label: 'Negative flash', group: 'hits', amount: 0.7, flashing: true, words: 'invert impact frame colours swap', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); float on = step(0.22, uHit); return vec4(mix(c.rgb, c.a - c.rgb, on * uAmount), c.a); }` },
  { id: 'colourFlash', label: 'Colour flash', group: 'hits', amount: 0.5, colour: '#e0202f', flashing: true, words: 'red tint hit damage beat', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); float k = uHit * min(1.0, uAmount * 1.7); return vec4(mix(c.rgb, (uColour * (0.35 + luma(c.rgb)) + luma(c.rgb) * 0.25) * c.a, k), c.a); }` },
  { id: 'strobeLight', label: 'Strobe', group: 'hits', amount: 0.5, flashing: true, words: 'flicker club fast black white lights', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); float f = floor(uTime * 12.0), k = mod(f, 3.0); return vec4(k < 1.0 ? c.rgb : k < 2.0 ? c.rgb * (1.0 - uAmount) : mix(c.rgb, vec3(c.a), uAmount * 0.7), c.a); }` },
  { id: 'twoToneHit', label: 'Two-colour impact', group: 'hits', amount: 0.5, colour: '#e8172b', flashing: true, words: 'red black manga anime impact frame punch', glsl: `${EDGES}
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float on = smoothstep(0.17, 0.25, uHit) * min(1.0, uAmount * 2.0), cut = step(0.42 + 0.10 * (noise(uv * 9.0) - 0.5), luma(c.rgb)); vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float a = atan(p.y, p.x) * 26.0, ray = step(0.55, noise(vec2(a, floor(uTime * 15.0)))) * smoothstep(0.30, 0.55, length(p)); float ink = max(1.0 - cut, step(0.55, edge(uv, 0.0035)));
      return vec4(mix(c.rgb, mix(uColour, vec3(0.03, 0.02, 0.04), clamp(ink + ray * 0.9, 0.0, 1.0)) * c.a, on), c.a);
    }` },
  { id: 'whiteInk', label: 'Sketch impact', group: 'hits', amount: 0.5, flashing: true, words: 'white lines pencil anime impact frame rough', glsl: `${EDGES}
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float beat = floor(uTime * 12.0); vec2 wob = (vec2(noise(uv * 26.0 + beat * 3.0), noise(uv * 26.0 + beat * 5.0 + 9.0)) - 0.5) * 0.010; float line = smoothstep(0.22, 0.62, edge(uv + wob, 0.0032)) + 0.6 * smoothstep(0.30, 0.75, edge(uv - wob * 1.6, 0.0045)); float side = step(0.5, fract(beat * 0.5)); vec3 look = vec3(abs(side - clamp(line, 0.0, 1.0))); float on = smoothstep(0.17, 0.25, uHit) * min(1.0, uAmount * 2.0); return vec4(mix(c.rgb, look * c.a, on), c.a);
    }` },
  { id: 'brokenGlass', label: 'Broken glass', group: 'hits', amount: 0.5, words: 'shatter crack mirror pieces smash', glsl: `
    vec4 effect(vec2 uv) {
      vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float far = length(p); vec2 q = vec2(atan(p.y, p.x) * 2.2, log(far + 0.06) * 2.6) + 20.0, cell = floor(q), best = vec2(0.0); float near = 9.0, next = 9.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 at = cell + vec2(float(x), float(y)); vec2 key = vec2(mod(at.x - 13.0, 14.0), at.y); vec2 d = at + 0.15 + 0.7 * vec2(rand(key), rand(key + 5.0)) - q; float l = dot(d, d); if (l < near) { next = near; near = l; best = key; } else if (l < next) next = l; }
      vec2 by = (vec2(rand(best + 2.0), rand(best + 8.0)) - 0.5) * 0.16 * uAmount; float crack = (1.0 - smoothstep(0.0, 0.055, sqrt(next) - sqrt(near))), glint = (rand(best + 4.0) - 0.42) * 0.30 * uAmount; vec4 c = tex(uv + by); return vec4(clamp(c.rgb * (1.0 + glint) + (crack * 0.75 + max(glint, 0.0) * 0.25) * uAmount * c.a, 0.0, c.a), c.a);
    }` },
  { id: 'glowLines', label: 'Glowing lines', group: 'hits', amount: 0.5, colour: '#49c6ff', words: 'neon edges outline energy anime electric', glsl: `${EDGES}
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float line = 0.0, glow = 0.0; line = smoothstep(0.25, 0.9, edge(uv, 0.0028));
      for (int i = 0; i < 6; i++) { float a = float(i) * 2.4; glow += smoothstep(0.3, 1.0, edge(uv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * 0.0028 * sqrt(float(i) * 1.7 + 1.0), 0.0042)); } float run = 0.65 + 0.35 * sin(uTime * 5.0 + uv.y * 9.0) + 0.5 * uHit; vec3 lit = (uColour * glow * 0.27 + (uColour * 0.7 + 0.3) * line) * run;
      return vec4(min(c.rgb * (1.0 - 0.55 * uAmount) + lit * c.a * min(1.4, uAmount * 2.0), c.a), c.a);
    }` },
  { id: 'blinds', label: 'Shutter bars', group: 'hits', amount: 0.5, words: 'lines blinds slide black stripes', glsl: `
    vec4 effect(vec2 uv) { float t = fract(uTime * 1.2), shut = exp(-t * 6.0) * min(1.0, uAmount * 2.0), k = abs(fract(uv.y * 9.0) - 0.5) * 2.0; vec4 c = tex(uv + vec2((mod(floor(uv.y * 9.0), 2.0) - 0.5) * 0.20 * shut, 0.0)); return vec4(c.rgb * smoothstep(0.0, 0.03, 1.0 - shut - k + 0.03), c.a); }` },
  { id: 'echoZoom', label: 'Echo zoom', group: 'hits', amount: 0.5, words: 'copies trail zoom outlines repeat anime', glsl: `
    vec4 effect(vec2 uv) {
      vec4 sum = tex(uv); float t = fract(uTime * 1.1);
      for (int i = 1; i < 5; i++) { float n = float(i), grow = 1.0 + (0.16 * n + 0.10) * uAmount * (0.35 + t); vec4 s = tex(0.5 + (uv - 0.5) / grow); float on = (1.0 - t) * 0.42 / n; sum = vec4(1.0 - (1.0 - clamp(sum.rgb, 0.0, 1.0)) * (1.0 - s.rgb * on), max(sum.a, s.a * on)); }
      return sum;
    }` },
  { id: 'edgeDarkHit', label: 'Dark pulse', group: 'hits', amount: 0.6, words: 'vignette beat heart fear close', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(0.5 + (uv - 0.5) * (1.0 - 0.06 * uHit * uAmount)); float far = length((uv - 0.5) * 1.35), v = smoothstep(0.85 - 0.60 * uHit * uAmount, 1.05 - 0.25 * uHit, far); return vec4(c.rgb * (1.0 - v * min(1.0, uAmount * 1.6)), c.a); }` },
];
