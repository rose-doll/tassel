const AROUND = `
    float cover(vec2 uv) { return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0) * tex(uv).a; }
    float ring(vec2 uv, float reach) { float a = 0.0; vec2 ratio = min(uRes.x, uRes.y) / uRes; for (int i = 0; i < 20; i++) { float turn = float(i) * 0.31416; a = max(a, cover(uv + vec2(cos(turn), sin(turn)) * ratio * reach * (i % 2 == 0 ? 1.0 : 0.96))); if (i % 2 == 0) a = max(a, cover(uv + vec2(cos(turn), sin(turn)) * ratio * reach * 0.5)); } return a; }
    vec4 under(vec4 top, vec4 below) { return top + below * (1.0 - top.a); }`;

export const CUTOUT_TRIMS = [
  { id: 'rainbowOutline', label: 'Rainbow outline', group: 'art', amount: 0.5, edges: true, words: 'border stroke colourful line pride', glsl: `${AROUND}
    vec4 effect(vec2 uv) { float a = smoothstep(0.35, 0.65, ring(uv, 0.006 + 0.030 * uAmount)); vec2 p = (uv - 0.5) * uRes / uRes.y; vec3 c = 0.55 + 0.45 * cos(6.28318 * (atan(p.y, p.x) / 6.28318 - uTime * 0.35 + vec3(0.0, 0.33, 0.67))); return under(tex(uv), vec4(c * a, a)); }` },
  { id: 'doubleOutline', label: 'Double outline', group: 'art', amount: 0.5, edges: true, colour: '#e0202f', words: 'two lines sticker border white stroke', glsl: `${AROUND}
    vec4 effect(vec2 uv) { float near = smoothstep(0.35, 0.65, ring(uv, 0.004 + 0.018 * uAmount)), far = smoothstep(0.35, 0.65, ring(uv, 0.008 + 0.036 * uAmount)); return under(under(tex(uv), vec4(vec3(near), near)), vec4(uColour * far, far)); }` },
  { id: 'neonOutline', label: 'Neon outline', group: 'art', amount: 0.5, edges: true, colour: '#3fe0ff', words: 'glow stroke light electric line', glsl: `${AROUND}
    vec4 effect(vec2 uv) { vec4 c = tex(uv); float line = smoothstep(0.3, 0.7, ring(uv, 0.006 + 0.008 * uAmount)), glow = 0.0; vec2 ratio = min(uRes.x, uRes.y) / uRes; for (int i = 0; i < 28; i++) { float a = float(i) * 2.39996 + rand(uv) * 0.5, r = sqrt((float(i) + 0.5) / 28.0) * (0.03 + 0.10 * uAmount); glow += cover(uv + vec2(cos(a), sin(a)) * ratio * r); } glow /= 28.0; float buzz = 0.92 + 0.08 * sin(uTime * 31.0) * step(0.4, noise(vec2(uTime * 4.0, 1.0))); vec3 lit = (uColour * glow * 1.9 + (uColour * 0.35 + 0.65) * line) * buzz; float a = min(1.0, max(lit.r, max(lit.g, lit.b))); return under(c, vec4(min(lit, 1.0), a)); }` },
  { id: 'silhouette', label: 'Silhouette', group: 'art', amount: 1, edges: true, colour: '#16131a', words: 'shape one colour shadow mystery reveal fill', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); return vec4(mix(c.rgb, uColour * c.a, uAmount), c.a); }` },
  { id: 'burnAway', label: 'Burn away', group: 'art', amount: 0.4, colour: '#ff7a1f', words: 'dissolve disappear ash fire vanish fade', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); vec2 p = uv * uRes / min(uRes.x, uRes.y); float n = noise(p * 5.0) * 0.45 + noise(mat2(0.8, -0.6, 0.6, 0.8) * p * 11.0 + 4.0) * 0.28 + noise(mat2(0.28, -0.96, 0.96, 0.28) * p * 24.0) * 0.17 + noise(p * 53.0) * 0.10, cut = n - uAmount * 1.12 + 0.06, keep = smoothstep(0.0, 0.012, cut), hot = (1.0 - smoothstep(0.0, 0.085, cut)) * step(0.005, uAmount), scorch = (1.0 - smoothstep(0.05, 0.16, cut)) * step(0.005, uAmount); vec3 v = c.rgb * (1.0 - 0.75 * scorch) + (uColour * hot * 1.3 + vec3(1.0, 0.85, 0.5) * hot * hot * hot) * c.a * (0.85 + 0.15 * noise(vec2(uTime * 9.0, n * 40.0))); return vec4(min(v, c.a) * keep, c.a * keep); }` },
  { id: 'fadeFeet', label: 'Soft bottom edge', group: 'art', amount: 0.5, words: 'fade bottom blend cutout float ghost', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); return c * (1.0 - smoothstep(0.999 - 0.85 * uAmount, 1.001, uv.y + 0.02 * noise(vec2(uv.x * 9.0, uTime * 0.6)) * uAmount)); }` },
];
