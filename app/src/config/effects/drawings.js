export const DRAWINGS = [
  { id: 'wiggle', label: 'Hand-drawn wiggle', group: 'art', amount: 0.4, words: 'jitter oscillate boil line shaky', glsl: `
    vec4 effect(vec2 uv) {
      float s = floor(uTime * 8.0) * 7.3;
      vec2 d = vec2(noise(uv * 14.0 + s), noise(uv * 14.0 + s + 50.0)) - 0.5;
      return tex(uv + d * 0.035 * uAmount);
    }` },
  { id: 'colourOutline', label: 'Colour outline', group: 'art', edges: true, amount: 0.4, words: 'stroke border line', colour: '#c8323c', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float a = 0.0;
      for (int i = 0; i < 32; i++) { float f = float(i) * 0.19635; float r = 0.024 * uAmount * (i % 2 == 0 ? 1.0 : 0.55); a = max(a, tex(uv + vec2(cos(f), sin(f) * uRes.x / uRes.y) * r).a); }
      return c + vec4(uColour, 1.0) * a * (1.0 - c.a);
    }` },
  { id: 'sticker', label: 'Sticker outline', group: 'art', edges: true, amount: 0.4, words: 'white border outline', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float a = 0.0;
      for (int i = 0; i < 24; i++) {
        float f = float(i) * 0.2618; float r = 0.02 * uAmount * (i % 2 == 0 ? 1.0 : 0.55);
        a = max(a, tex(uv + vec2(cos(f), sin(f) * uRes.x / uRes.y) * r).a);
      }
      return c + vec4(1.0, 0.98, 0.94, 1.0) * a * (1.0 - c.a);
    }` },
  { id: 'aura', label: 'Glowing aura', group: 'art', edges: true, amount: 0.6, words: 'neon power anime light', colour: '#e0ac4c', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float a = 0.0;
      for (int i = 0; i < 40; i++) { float f = float(i) + rand(uv); float r = sqrt(f / 40.0) * 0.085 * (0.4 + uAmount); a += tex(uv + vec2(cos(f * 2.4), sin(f * 2.4) * uRes.x / uRes.y) * r).a * (1.0 - f / 44.0); }
      a = clamp(a / 20.0 * 1.7 * uAmount * (0.85 + 0.15 * sin(uTime * 4.0)), 0.0, 1.0); return c + vec4(mix(uColour, vec3(1.0), a * a * 0.5) * a, a) * (1.0 - c.a);
    }` },
  { id: 'dropShadow', label: 'Soft shadow', group: 'art', edges: true, amount: 0.5, words: 'drop depth', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float a = 0.0; vec2 d = vec2(0.02, 0.02 * uRes.x / uRes.y) * (0.3 + uAmount);
      for (int i = 0; i < 24; i++) { float f = float(i) + rand(uv); float r = sqrt(f / 24.0) * 0.028; a += tex(uv - d + vec2(cos(f * 2.4), sin(f * 2.4) * uRes.x / uRes.y) * r).a; }
      a = a / 24.0 * (0.35 + 0.5 * uAmount); return c + vec4(0.0, 0.0, 0.0, a) * (1.0 - c.a);
    }` },
  { id: 'longShadow', label: 'Long shadow', group: 'art', amount: 0.5, words: 'graphic retro', colour: '#5a1118', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float a = 0.0; vec2 d = vec2(1.0, uRes.x / uRes.y) * 0.3 * uAmount / 40.0;
      for (int i = 1; i < 41; i++) a = max(a, tex(uv - d * float(i)).a * (1.0 - float(i) / 52.0)); a *= 0.75; return c + vec4(uColour * a, a) * (1.0 - c.a);
    }` },
  { id: 'paperCutout', label: 'Paper cutout', group: 'art', amount: 0.6, words: 'collage sticker scrapbook', glsl: `
    vec4 effect(vec2 uv) {
      vec2 w = (vec2(noise(uv * 26.0), noise(uv * 26.0 + 40.0)) - 0.5) * 0.012 * uAmount; vec4 c = tex(uv); float a = 0.0; float sh = 0.0;
      for (int i = 0; i < 24; i++) { float f = float(i) * 0.2618; vec2 r = vec2(cos(f), sin(f) * uRes.x / uRes.y) * 0.016 * uAmount; a = max(a, tex(uv + w + r).a); sh = max(sh, tex(uv + w + r - vec2(0.008, 0.012)).a); }
      a = smoothstep(0.4, 0.6, a); vec3 paper = vec3(0.97, 0.95, 0.92) - (noise(uv * 160.0) - 0.5) * 0.07;
      vec4 under = vec4(paper * a, a); under += vec4(0.0, 0.0, 0.0, 0.4 * smoothstep(0.4, 0.6, sh)) * (1.0 - under.a); return c + under * (1.0 - c.a);
    }` },
  { id: 'pencil', label: 'Pencil sketch', group: 'art', amount: 0.8, words: 'drawing paper line', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; float s = floor(uTime * 6.0); vec2 w = uv + (vec2(noise(uv * 30.0 + s), noise(uv * 30.0 - s)) - 0.5) * 0.004; vec4 c = tex(w); vec2 px = 1.5 / vec2(1080.0, 1080.0 / wide);
      float gx = luma(tex(w + vec2(px.x, 0.0)).rgb) - luma(tex(w - vec2(px.x, 0.0)).rgb); float gy = luma(tex(w + vec2(0.0, px.y)).rgb) - luma(tex(w - vec2(0.0, px.y)).rgb);
      float line = smoothstep(0.03, 0.22, length(vec2(gx, gy))); float l = luma(c.rgb) / max(c.a, 0.001);
      float hatch = smoothstep(0.35, 0.65, noise(vec2((uv.x + uv.y / wide) * 330.0, (uv.x - uv.y / wide) * 24.0))) * (1.0 - smoothstep(0.15, 0.6, l)) * 0.55;
      vec3 g = mix(vec3(0.97, 0.95, 0.91), vec3(0.16, 0.14, 0.17), max(line, hatch)); return vec4(mix(c.rgb, g * c.a, uAmount), c.a);
    }` },
  { id: 'cutWhite', label: 'Remove white paper', group: 'art', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec3 rgb = c.rgb / max(c.a, 0.001);
      float low = min(rgb.r, min(rgb.g, rgb.b)); float edge = 1.0 - 0.6 * uAmount;
      return c * (1.0 - smoothstep(edge - 0.12, edge + 0.04, low));
    }` },
  { id: 'cutGreen', label: 'Remove green screen', group: 'art', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float other = max(c.r, c.b);
      float key = smoothstep(0.32 - 0.3 * uAmount, 0.45 - 0.3 * uAmount, c.g - other);
      c.g = min(c.g, other + 0.05); return c * (1.0 - key);
    }` },
  { id: 'cutColour', label: 'Remove a colour', group: 'art', amount: 0.3, picked: true, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec3 rgb = c.rgb / max(c.a, 0.001);
      float reach = 0.05 + 0.6 * uAmount;
      return c * smoothstep(reach * 0.75, reach, distance(rgb, uColour));
    }` },
];
