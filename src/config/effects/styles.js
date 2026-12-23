const EDGES = `
    float bright(vec2 uv) { return luma(tex(uv).rgb); }
    float edge(vec2 uv, float reach) {
      vec2 s = reach * min(uRes.x, uRes.y) / uRes;
      return length(vec2(bright(uv + vec2(s.x, 0.0)) - bright(uv - vec2(s.x, 0.0)), bright(uv + vec2(0.0, s.y)) - bright(uv - vec2(0.0, s.y))));
    }`;

export const STYLES = [
  { id: 'celShade', label: 'Cel shading', group: 'looks', amount: 0.6, words: 'anime cartoon flat lines toon drawing', glsl: `${EDGES}
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv), sum = vec4(0.0); float whole = 0.0; vec2 s = 5.0 / 700.0 * min(uRes.x, uRes.y) / uRes;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 n = tex(uv + vec2(float(x), float(y)) * 0.5 * s); float w = exp(-18.0 * dot(n.rgb - c.rgb, n.rgb - c.rgb)); sum += n * w; whole += w; }
      vec3 v = sum.rgb / whole; float l = max(luma(v), 0.001), stepped = (floor(l * 5.0 + 0.35) + 0.15) / 5.0; v = mix(vec3(l), v, 1.35) * mix(1.0, stepped / l, 0.75); float line = smoothstep(0.10, 0.26, edge(uv, 0.0022)); return vec4(mix(c.rgb, clamp(v, 0.0, c.a) * (1.0 - 0.88 * line), min(1.0, uAmount * 1.5)), c.a);
    }` },
  { id: 'oilPaint', label: 'Oil paint', group: 'looks', amount: 0.6, words: 'painting brush art canvas', glsl: `
    vec4 effect(vec2 uv) {
      vec2 s = (1.0 + 9.0 * uAmount) / 700.0 * min(uRes.x, uRes.y) / uRes / 1.5; vec4 best = tex(uv); float least = 99.0;
      for (int k = 0; k < 4; k++) { vec2 side = vec2(k == 0 || k == 3 ? -1.0 : 1.0, k < 2 ? -1.0 : 1.0); vec4 mean = vec4(0.0); vec3 square = vec3(0.0); for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) { vec4 n = tex(uv + side * vec2(float(x), float(y)) * s * 1.5); mean += n; square += n.rgb * n.rgb; } mean /= 9.0; vec3 spread = square / 9.0 - mean.rgb * mean.rgb; float all = spread.r + spread.g + spread.b; if (all < least) { least = all; best = mean; } }
      float l = luma(best.rgb), weave = noise(uv * uRes / min(uRes.x, uRes.y) * vec2(330.0, 300.0)); return vec4(clamp(mix(vec3(l), best.rgb, 1.18) * (0.95 + 0.10 * weave), 0.0, best.a), best.a);
    }` },
  { id: 'watercolour', label: 'Watercolour', group: 'looks', amount: 0.6, words: 'paint soft paper wash art watercolor', glsl: `${EDGES}
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec2 p = uv * uRes / min(uRes.x, uRes.y); vec2 wob = (vec2(noise(p * 13.0), noise(p * 13.0 + 7.0)) - 0.5) * 0.030; vec4 sum = vec4(0.0); for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt(float(i) + 0.5) * 0.0032; sum += tex(uv + wob + vec2(cos(a), sin(a)) * r); } vec3 v = sum.rgb / 12.0; float l = luma(v), pool = smoothstep(0.03, 0.20, edge(uv + wob, 0.007)), paper = noise(p * 210.0) * 0.5 + noise(p * 95.0) * 0.5, bloom = noise(p * 4.0) * 0.6 + noise(p * 11.0) * 0.4;
      v = mix(vec3(l), v, 1.25); v = 1.0 - (1.0 - v) * (0.62 + 0.42 * bloom); v = v * (1.0 - 0.28 * pool) * (0.93 + 0.09 * paper) + 0.05; return vec4(mix(c.rgb, clamp(v, 0.0, 1.0) * c.a, min(1.0, uAmount * 1.6)), c.a);
    }` },
  { id: 'crossHatch', label: 'Pen shading', group: 'looks', amount: 0.6, words: 'hatching ink lines sketch drawing black white', glsl: `${EDGES}
    float stroke(vec2 p, float turn, float many) { vec2 q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p; return smoothstep(0.14, 0.32, abs(fract(q.y * many + 0.35 * noise(q * 9.0)) - 0.5)); }
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec2 p = uv * uRes / min(uRes.x, uRes.y); float l = luma(c.rgb), v = 1.0; if (l < 0.72) v *= stroke(p, 0.78, 74.0); if (l < 0.50) v *= stroke(p, -0.78, 74.0); if (l < 0.30) v *= stroke(p, 0.10, 88.0); if (l < 0.14) v *= stroke(p, 1.50, 88.0); v = min(v, 1.0 - smoothstep(0.08, 0.22, edge(uv, 0.0024))); vec3 look = mix(vec3(0.10, 0.09, 0.14), vec3(0.97, 0.95, 0.90), v); return vec4(mix(c.rgb, look * c.a, min(1.0, uAmount * 1.6)), c.a);
    }` },
  { id: 'stainedGlass', label: 'Stained glass', group: 'looks', amount: 0.5, words: 'mosaic window cells church colourful', glsl: `
    vec4 effect(vec2 uv) {
      vec2 ratio = uRes / min(uRes.x, uRes.y), q = uv * ratio * mix(46.0, 14.0, uAmount), cell = floor(q), best = vec2(0.0); float near = 9.0, next = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 at = cell + vec2(float(x), float(y)), spot = at + 0.1 + 0.8 * vec2(rand(at), rand(at + 9.0)); float l = length(spot - q); if (l < near) { next = near; near = l; best = spot; } else if (l < next) next = l; }
      vec4 here = tex(uv), c = tex(best / (ratio * mix(46.0, 14.0, uAmount))); float lead = smoothstep(0.05, 0.13, next - near), lit = 1.10 + 0.25 * (rand(best) - 0.5) - near * 0.22; return vec4(clamp(mix(vec3(luma(c.rgb)), c.rgb, 1.45) * lit, 0.0, 1.0) * lead, max(c.a, here.a * (1.0 - lead)));
    }` },
  { id: 'pocketGame', label: 'Pocket game', group: 'looks', amount: 0.6, colour: '#8bac0f', words: 'pixel retro game green dither 8 bit handheld', glsl: `
    vec4 effect(vec2 uv) {
      float many = mix(260.0, 90.0, uAmount); vec2 grid = floor(many * uRes / min(uRes.x, uRes.y)), cell = floor(uv * grid); vec4 c = tex((cell + 0.5) / grid); ivec2 k = ivec2(mod(cell, 4.0)); int order = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5)[k.x + k.y * 4]; float l = smoothstep(0.05, 0.92, luma(c.rgb)), tone = floor(l * 3.0 + (float(order) + 0.5) / 16.0) / 3.0; vec3 look = mix(uColour * vec3(0.10, 0.33, 0.35), uColour * 1.12 + 0.03, tone); vec2 f = fract(uv * grid); look *= 1.0 - 0.10 * step(0.86, max(f.x, f.y)); return vec4(clamp(look, 0.0, 1.0) * c.a, c.a);
    }` },
  { id: 'ledScreen', label: 'LED screen', group: 'looks', amount: 0.5, words: 'dots stadium wall lights pixels concert', glsl: `
    vec4 effect(vec2 uv) { float many = mix(190.0, 60.0, uAmount); vec2 grid = floor(many * uRes / min(uRes.x, uRes.y)), cell = floor(uv * grid), f = fract(uv * grid) - 0.5; vec4 c = tex((cell + 0.5) / grid); float l = luma(c.rgb), lamp = (1.0 - smoothstep(0.24, 0.46, length(f))); return vec4(min(c.rgb * lamp * 1.55 + c.rgb * 0.10, c.a), c.a); }` },
  { id: 'inkWash', label: 'Ink wash', group: 'looks', amount: 0.6, words: 'sumi brush japanese black white paper painting', glsl: `${EDGES}
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec2 p = uv * uRes / min(uRes.x, uRes.y), wob = (vec2(noise(p * 9.0), noise(p * 9.0 + 5.0)) - 0.5) * 0.045; float l = 0.0; for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, r = sqrt(float(i)) * 0.0045; l += bright(uv + wob * 0.6 + vec2(cos(a), sin(a)) * r); } l /= 10.0; float bleed = noise(p * 5.0) * 0.5 + noise(p * 17.0) * 0.3 + noise(p * 60.0) * 0.2, tone = smoothstep(0.02, 0.78, l + (bleed - 0.5) * 0.24); tone = mix(tone, floor(tone * 4.0 + 0.5) / 4.0, 0.55); float line = smoothstep(0.07, 0.22, edge(uv + wob * 0.18, 0.0045)); vec3 look = mix(vec3(0.09, 0.09, 0.13), vec3(0.96, 0.94, 0.88), tone * (1.0 - 0.75 * line)) * (0.96 + 0.05 * noise(p * vec2(280.0, 90.0))); return vec4(mix(c.rgb, look * c.a, min(1.0, uAmount * 1.6)), c.a);
    }` },
];
