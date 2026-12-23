export const FILTERS = [
  { id: 'crimson', label: 'Crimson tea', group: 'filters', family: 'warm', amount: 0.7, words: 'red warm', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = luma(c.rgb);
      vec3 g = mix(vec3(0.10, 0.03, 0.03), vec3(1.0, 0.90, 0.78), smoothstep(0.0, 1.0, l));
      g = mix(g, vec3(0.78, 0.16, 0.18), 0.35 * (1.0 - abs(l * 2.0 - 1.0)));
      return vec4(mix(c.rgb, mix(g, c.rgb, 0.35) * c.a, uAmount), c.a);
    }` },
  { id: 'greenDusk', label: 'Green dusk', group: 'filters', family: 'cool', amount: 0.7, words: 'teal', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = luma(c.rgb);
      vec3 g = c.rgb * mix(vec3(0.62, 0.95, 0.85), vec3(1.12, 1.03, 0.85), l) + vec3(0.0, 0.025, 0.02) * c.a;
      return vec4(mix(c.rgb, (g - 0.5 * c.a) * 1.12 + 0.5 * c.a, uAmount), c.a);
    }` },
  { id: 'mono', label: 'Ink', group: 'filters', family: 'ink', amount: 1, words: 'black and white bw mono black white grey', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = clamp((luma(c.rgb) - 0.5 * c.a) * 1.25 + 0.5 * c.a, 0.0, c.a);
      return vec4(mix(c.rgb, vec3(l), uAmount), c.a);
    }` },
  { id: 'manga', label: 'Manga ink', group: 'filters', family: 'ink', amount: 0.8, words: 'bw anime comic black white', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); vec2 px = 1.6 / vec2(1080.0, 1080.0 / wide); float l = luma(c.rgb);
      float gx = luma(tex(uv + vec2(px.x, 0.0)).rgb) - luma(tex(uv - vec2(px.x, 0.0)).rgb); float gy = luma(tex(uv + vec2(0.0, px.y)).rgb) - luma(tex(uv - vec2(0.0, px.y)).rgb);
      float line = smoothstep(0.08, 0.28, length(vec2(gx, gy))); vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * uv * vec2(wide, 1.0) * 130.0;
      float tone = smoothstep(-0.1, 0.1, length(fract(p) - 0.5) - 0.42); float v = l > 0.62 * c.a ? 1.0 : l > 0.28 * c.a ? mix(0.25, 1.0, tone) : 0.05;
      return vec4(mix(c.rgb, vec3(v * (1.0 - line)) * c.a, uAmount), c.a);
    }` },
  { id: 'golden', label: 'Golden hour', group: 'filters', family: 'warm', amount: 0.7, words: 'sunset warm orange', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = luma(c.rgb); vec3 g = c.rgb * mix(vec3(0.92, 0.78, 0.85), vec3(1.2, 1.03, 0.74), l) + vec3(0.05, 0.02, 0.0) * c.a; return vec4(mix(c.rgb, min(g, vec3(c.a)), uAmount), c.a);
    }` },
  { id: 'moonlight', label: 'Moonlight', group: 'filters', family: 'night', amount: 0.7, words: 'night blue cold sad', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = luma(c.rgb); vec3 g = mix(vec3(l), c.rgb, 0.45) * mix(vec3(0.42, 0.55, 0.95), vec3(0.92, 1.0, 1.1), l) * 0.88; return vec4(mix(c.rgb, min(g, vec3(c.a)), uAmount), c.a);
    }` },
  { id: 'pastel', label: 'Pastel', group: 'filters', family: 'soft', amount: 0.7, words: 'pink cute soft kawaii', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec3 g = mix(c.rgb, vec3(1.0, 0.93, 0.96) * c.a, 0.38); g = mix(g, g * g * (3.0 - 2.0 * g), 0.35); g += vec3(0.03, 0.0, 0.03) * c.a; return vec4(mix(c.rgb, min(g, vec3(c.a)), uAmount), c.a);
    }` },
  { id: 'faded', label: 'Faded', group: 'filters', family: 'film', amount: 0.6, words: 'vintage matte soft', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = luma(c.rgb); vec3 g = mix(vec3(l), c.rgb, 0.72) * 0.82 + vec3(0.115, 0.105, 0.125) * c.a; return vec4(mix(c.rgb, g, uAmount), c.a);
    }` },
  { id: 'neon', label: 'Neon night', group: 'filters', family: 'night', amount: 0.7, words: 'purple cyber city pink blue', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = luma(c.rgb); vec3 g = mix(vec3(0.10, 0.02, 0.30), vec3(0.95, 0.15, 0.65), smoothstep(0.05, 0.55, l)); g = mix(g, vec3(0.35, 0.95, 1.0), smoothstep(0.5, 0.95, l));
      return vec4(mix(c.rgb, mix(c.rgb, g * c.a, 0.7), uAmount), c.a);
    }` },
  { id: 'duotone', label: 'Two colours', group: 'filters', family: 'bold', amount: 0.8, words: 'tint red poster', colour: '#c8323c', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float l = smoothstep(0.05, 0.95, luma(c.rgb) / max(c.a, 0.001));
      vec3 g = l < 0.5 ? mix(uColour * 0.16, uColour, l * 2.0) : mix(uColour, mix(uColour, vec3(1.0), 0.9), l * 2.0 - 1.0); return vec4(mix(c.rgb, g * c.a, uAmount), c.a);
    }` },
  { id: 'poster', label: 'Poster', group: 'filters', family: 'bold', amount: 0.6, words: 'posterize posterise flat pop art cartoon', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); float n = mix(9.0, 2.6, uAmount); vec3 g = floor(c.rgb * n + 0.5) / n; return vec4(mix(c.rgb, clamp((g - 0.5 * c.a) * 1.1 + 0.5 * c.a, 0.0, c.a), min(1.0, uAmount * 3.0)), c.a); }` },
  { id: 'onlyRed', label: 'Only red', group: 'filters', family: 'oneColour', amount: 1, words: 'black white splash', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float red = smoothstep(0.08, 0.28, c.r - max(c.g, c.b) * 1.15); return vec4(mix(c.rgb, mix(vec3(luma(c.rgb)), c.rgb, red), uAmount), c.a);
    }` },
  { id: 'negative', label: 'Negative', group: 'filters', family: 'bold', amount: 1, words: 'invert opposite', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); return vec4(mix(c.rgb, c.a - c.rgb, uAmount), c.a); }` },
];
