export const COLOUR = [
  { id: 'brightness', label: 'Brightness', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec3 rgb = c.rgb / max(c.a, 0.001);
      return vec4(pow(clamp(rgb, 0.0, 1.0), vec3(exp2(-1.4 * u))) * c.a, c.a);
    }` },
  { id: 'contrast', label: 'Contrast', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0;
      return vec4(clamp((c.rgb - 0.5 * c.a) * (u > 0.0 ? 1.0 + u : 1.0 + 0.75 * u) + 0.5 * c.a, 0.0, c.a), c.a);
    }` },
  { id: 'saturation', label: 'Saturation', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); return vec4(clamp(mix(vec3(luma(c.rgb)), c.rgb, uAmount * 2.0), 0.0, c.a), c.a);
    }` },
  { id: 'vibrance', label: 'Vivid', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec3 rgb = c.rgb / max(c.a, 0.001);
      float l = luma(rgb); float have = max(rgb.r, max(rgb.g, rgb.b)) - min(rgb.r, min(rgb.g, rgb.b)); rgb = mix(vec3(l), rgb, 1.0 + u * (1.0 - have) * 0.95);
      return vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a);
    }` },
  { id: 'warmth', label: 'Warmth', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0;
      return vec4(clamp(c.rgb * (1.0 + u * vec3(0.22, 0.03, -0.26)), 0.0, c.a), c.a);
    }` },
  { id: 'tint', label: 'Green to pink', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec3 rgb = c.rgb / max(c.a, 0.001);
      rgb *= 1.0 + u * vec3(0.10, -0.20, 0.12);
      return vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a);
    }` },
  { id: 'hue', label: 'Colour shift', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec3 rgb = c.rgb / max(c.a, 0.001);
      float a = u * 3.14159; vec3 k = vec3(0.57735); rgb = rgb * cos(a) + cross(k, rgb) * sin(a) + k * dot(k, rgb) * (1.0 - cos(a));
      return vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a);
    }` },
  { id: 'highlights', label: 'Bright parts', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec3 rgb = c.rgb / max(c.a, 0.001);
      rgb += rgb * smoothstep(0.35, 1.0, luma(rgb)) * u * 0.45;
      return vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a);
    }` },
  { id: 'shadows', label: 'Dark parts', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec3 rgb = c.rgb / max(c.a, 0.001);
      float dark = 1.0 - smoothstep(0.0, 0.6, luma(rgb)); rgb = u > 0.0 ? mix(rgb, pow(rgb, vec3(0.6)), u * dark) : rgb * (1.0 + u * 0.7 * dark);
      return vec4(clamp(rgb, 0.0, 1.0) * c.a, c.a);
    }` },
  { id: 'sharpen', label: 'Sharpness', group: 'colour', amount: 0.5, glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); float u = uAmount * 2.0 - 1.0; vec2 px = 1.6 / vec2(1080.0, 1080.0 / wide); vec4 b = vec4(0.0);
      for (int i = 0; i < 8; i++) b += tex(uv + vec2(cos(float(i) * 0.7854), sin(float(i) * 0.7854)) * px); b /= 8.0;
      vec3 rgb = u > 0.0 ? c.rgb + (c.rgb - b.rgb) * u * 2.2 : mix(c.rgb, b.rgb, -u); return vec4(clamp(rgb, 0.0, c.a), c.a);
    }` },
];
