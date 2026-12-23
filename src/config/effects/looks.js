export const LOOKS = [
  { id: 'lightLeak', label: 'Light leak', group: 'looks', amount: 0.6, words: 'leak film warm orange sun', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float t = uTime * 0.55;
      float a = noise(vec2(uv.y * 1.6 + t, t * 0.8)) * 1.1 - uv.x * 0.95 + 0.15;
      float b = noise(vec2(uv.y * 1.3 - t * 0.7, 9.0 + t)) * 1.0 - (1.0 - uv.x) * 1.15 + 0.05;
      vec3 warm = vec3(1.0, 0.38, 0.10) * smoothstep(0.0, 0.7, a) + vec3(1.0, 0.75, 0.35) * smoothstep(0.35, 0.95, a);
      warm += vec3(0.95, 0.16, 0.30) * smoothstep(0.05, 0.75, b);
      warm *= uAmount * (0.8 + 0.3 * noise(vec2(uTime * 3.0, 2.0))); warm = min(warm, 1.0);
      return vec4(1.0 - (1.0 - c.rgb) * (1.0 - warm), max(c.a, max(warm.r, max(warm.g, warm.b))));
    }` },
  { id: 'edges', label: 'Dark edges', group: 'looks', amount: 0.6, words: 'vignette vignette', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float v = smoothstep(0.25, 0.85, length(uv - 0.5) * 1.15);
      return vec4(c.rgb * (1.0 - v * uAmount), c.a);
    }` },
  { id: 'glow', label: 'Glow', group: 'looks', amount: 0.5, words: 'bloom light', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec3 sum = vec3(0.0);
      for (int i = 0; i < 32; i++) {
        float f = float(i) + rand(uv); float r = sqrt(f / 32.0) * 0.07;
        vec3 s = tex(uv + vec2(cos(f * 2.4), sin(f * 2.4) * uRes.x / uRes.y) * r).rgb;
        sum += s * smoothstep(0.35, 0.95, luma(s));
      }
      vec3 g = sum / 32.0 * 1.3 * uAmount;
      vec3 rgb = c.rgb + g * (1.0 - c.rgb * 0.6);
      return vec4(rgb, max(c.a, clamp(luma(g), 0.0, 1.0)));
    }` },
  { id: 'coolLeak', label: 'Dream leak', group: 'looks', amount: 0.6, words: 'leak pink purple pastel', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); float t = uTime * 0.4;
      float a = noise(uv * vec2(1.4, 1.1) + vec2(t, -t)); float b = noise(uv * vec2(1.2, 1.6) + vec2(-t, t * 0.6) + 20.0);
      vec3 light = vec3(0.55, 0.35, 1.0) * smoothstep(0.45, 0.95, a) + vec3(1.0, 0.45, 0.75) * smoothstep(0.5, 0.95, b);
      light = min(light * 1.1 * uAmount, 1.0);
      return vec4(1.0 - (1.0 - c.rgb) * (1.0 - light), max(c.a, max(light.r, light.b)));
    }` },
  { id: 'petals', label: 'Falling petals', group: 'looks', amount: 0.6, words: 'sakura cherry blossom anime flower wind', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv);
      for (int k = 0; k < 4; k++) {
        float z = float(k); float n = 3.0 + z * 1.6; vec2 g = uv * vec2(wide, 1.0) * n;
        g += vec2(uTime * 0.35 + 0.35 * sin(uTime * 0.8 + z + g.y * 0.7), -uTime * (0.5 + 0.12 * z)) + z * 7.3; vec2 cell = floor(g);
        if (rand(cell + z) > 0.2 + 0.65 * uAmount) continue;
        vec2 q = fract(g) - 0.5 - (vec2(rand(cell + 1.0), rand(cell + 2.0)) - 0.5) * 0.5; float a = rand(cell) * 6.28 + uTime * (0.6 + rand(cell + 3.0));
        q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.y /= 0.35 + 0.65 * abs(cos(a * 1.3)); float soft = 0.012 + 0.03 * step(z, 0.5);
        float body = length(vec2(q.x, q.y * 1.7 + q.x * q.x * 1.5)) - 0.15; float notch = 0.03 - length(q - vec2(0.155, 0.0));
        float m = smoothstep(soft, -soft, max(body, notch)) * 0.95; vec3 tint = mix(vec3(1.0, 0.72, 0.80), vec3(1.0, 0.90, 0.93), clamp(q.x * 4.0 + 0.5, 0.0, 1.0));
        c = vec4(mix(c.rgb, tint, m), max(c.a, m));
      }
      return c;
    }` },
  { id: 'sparkles', label: 'Sparkles', group: 'looks', amount: 0.6, words: 'glitter stars twinkle shiny', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); float light = 0.0;
      for (int k = 0; k < 2; k++) {
        float n = 7.0 + 6.0 * float(k); vec2 g = uv * vec2(wide, 1.0) * n; vec2 cell = floor(g);
        vec2 q = fract(g) - 0.5 - (vec2(rand(cell), rand(cell + 9.0)) - 0.5) * 0.6; float t = uTime * 0.9 + rand(cell + 4.0) * 8.0;
        float on = step(0.72, rand(cell + floor(t) * 3.1)) * squared(sin(fract(t) * 3.1416));
        float star = 0.0016 / (abs(q.x) * abs(q.y) + 0.0016) * smoothstep(0.3 * on, 0.0, length(q)); light += star * on;
      }
      vec3 g = min(light * uAmount * 1.5, 1.0) * vec3(1.0, 0.96, 0.86); return vec4(1.0 - (1.0 - c.rgb) * (1.0 - g), max(c.a, g.r));
    }` },
  { id: 'dream', label: 'Soft dream', group: 'looks', amount: 0.5, words: 'soft haze', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec4 sum = vec4(0.0);
      for (int i = 0; i < 28; i++) {
        float f = float(i) + rand(uv); float r = sqrt(f / 28.0) * 0.035;
        sum += tex(uv + vec2(cos(f * 2.4), sin(f * 2.4) * uRes.x / uRes.y) * r);
      }
      vec4 b = sum / 28.0;
      vec3 lit = c.a * c.a > 0.0 ? 1.0 - (1.0 - c.rgb) * (1.0 - b.rgb * 0.7) : b.rgb;
      return vec4(mix(c.rgb, lit * vec3(1.03, 0.98, 0.97), uAmount), c.a);
    }` },
  { id: 'oldFilm', label: 'Old film', group: 'looks', amount: 0.6, words: 'grain super 8 flicker noise vintage scratch brown retro', glsl: `
    vec4 effect(vec2 uv) {
      float f = floor(uTime * 16.0); vec4 c = tex(uv + (vec2(rand(vec2(f, 1.0)), rand(vec2(1.0, f))) - 0.5) * 0.006 * uAmount);
      float l = luma(c.rgb); vec3 rgb = mix(c.rgb, l * vec3(1.08, 0.95, 0.74), 0.85 * uAmount);
      float x = rand(vec2(floor(f / 5.0), 4.0)); rgb += (1.0 - smoothstep(0.0, 0.0018, abs(uv.x - x))) * 0.3 * uAmount * c.a;
      vec2 cell = floor(uv * vec2(18.0, 30.0)); vec2 spot = fract(uv * vec2(18.0, 30.0)) - vec2(rand(cell + f), rand(cell - f));
      rgb *= 1.0 - uAmount * step(0.985, rand(cell * 1.7 + f)) * (1.0 - smoothstep(0.08, 0.16, length(spot)));
      rgb += (rand(uv + fract(uTime)) - 0.5) * 0.16 * uAmount * c.a;
      return vec4(clamp(rgb * (1.0 - 0.5 * uAmount * smoothstep(0.35, 0.8, length(uv - 0.5))), 0.0, 1.0), c.a);
    }` },
  { id: 'tape', label: 'Old tape', group: 'looks', amount: 0.5, words: 'grain noise vhs retro', glsl: `
    vec4 effect(vec2 uv) {
      vec2 p = uv + vec2((noise(vec2(uv.y * 40.0, uTime * 9.0)) - 0.5) * 0.014 * uAmount, 0.0);
      float s = 0.007 * uAmount; vec4 m = tex(p);
      vec3 rgb = vec3(tex(p + vec2(s, 0.0)).r, m.g, tex(p - vec2(s, 0.0)).b);
      rgb *= 1.0 - 0.18 * uAmount * (0.5 + 0.5 * sin(uv.y * 900.0));
      rgb += (rand(uv + fract(uTime)) - 0.5) * 0.22 * uAmount * m.a;
      return vec4(clamp(rgb, 0.0, 1.0), m.a);
    }` },
  { id: 'blur', label: 'Blur', group: 'looks', amount: 0.4, words: 'unfocus', glsl: `
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 40; i++) {
        float f = float(i) + rand(uv); float r = sqrt(f / 40.0) * 0.09 * uAmount;
        sum += tex(uv + vec2(cos(f * 2.4), sin(f * 2.4) * uRes.x / uRes.y) * r);
      }
      return sum / 40.0;
    }` },
  { id: 'edgeBlur', label: 'Blurry edges', group: 'looks', amount: 0.6, words: 'focus lens soft', glsl: `
    vec4 effect(vec2 uv) {
      float far = smoothstep(0.18, 0.62, length(uv - 0.5)); vec4 sum = vec4(0.0);
      for (int i = 0; i < 32; i++) {
        float f = float(i) + rand(uv); float r = sqrt(f / 32.0) * 0.09 * uAmount * far;
        sum += tex(uv + vec2(cos(f * 2.4), sin(f * 2.4) * uRes.x / uRes.y) * r);
      }
      return sum / 32.0;
    }` },
  { id: 'lightRays', label: 'Light rays', group: 'looks', amount: 0.5, words: 'god rays sun glow', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec2 sun = vec2(0.5 + 0.18 * sin(uTime * 0.5), 0.02); vec3 sum = vec3(0.0); vec2 d = (sun - uv) / 34.0; vec2 p = uv + d * rand(uv);
      for (int i = 0; i < 28; i++) { vec3 s = tex(clamp(p, 0.0, 1.0)).rgb; sum += s * smoothstep(0.45, 0.95, luma(s)) * (1.0 - float(i) / 28.0); p += d; }
      vec3 g = sum / 28.0 * 4.2 * uAmount * vec3(1.0, 0.94, 0.8);
      return vec4(1.0 - (1.0 - c.rgb) * exp(-g), max(c.a, clamp(luma(g), 0.0, 1.0)));
    }` },
  { id: 'scanlines', label: 'TV lines', group: 'looks', amount: 0.5, words: 'crt screen retro', glsl: `
    vec4 effect(vec2 uv) {
      vec2 q = uv - 0.5; vec2 p = 0.5 + q * (1.0 + 0.12 * uAmount * dot(q, q) * 2.0); float s = 0.003 * uAmount;
      vec4 m = tex(p); vec3 rgb = vec3(tex(p + vec2(s, 0.0)).r, m.g, tex(p - vec2(s, 0.0)).b);
      rgb *= 1.0 - 0.45 * uAmount * (0.5 + 0.5 * cos(uv.y * 160.0 * 6.2832)); rgb *= 1.0 + 0.25 * uAmount;
      rgb += 0.05 * uAmount * (1.0 - smoothstep(0.0, 0.12, abs(fract(uv.y - uTime * 0.22) - 0.5))) * m.a;
      return vec4(clamp(rgb, 0.0, 1.0), m.a);
    }` },
  { id: 'halftone', label: 'Comic dots', group: 'looks', amount: 0.6, words: 'halftone dots manga print pop art', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); vec2 p = uv * vec2(wide, 1.0) * mix(130.0, 55.0, uAmount); p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p;
      float l = luma(c.rgb) / max(c.a, 0.001); float dotted = smoothstep(-0.08, 0.08, length(fract(p) - 0.5) - 0.56 * sqrt(1.0 - clamp(l, 0.0, 1.0)));
      vec3 bright = clamp(mix(vec3(luma(c.rgb)), c.rgb, 1.35) * 1.25 + 0.05 * c.a, 0.0, 1.0); vec3 rgb = mix(bright * 0.45, bright, dotted);
      return vec4(mix(c.rgb, rgb, min(1.0, uAmount * 1.6)), c.a);
    }` },
  { id: 'dust', label: 'Floating dust', group: 'looks', amount: 0.6, words: 'particles gold magic', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); float all = 0.0;
      for (int k = 0; k < 4; k++) {
        float z = float(k); float n = 8.0 + z * 6.0; vec2 g = uv * vec2(wide, 1.0) * n + vec2(uTime * 0.25 + noise(vec2(uTime * 0.4, z)), uTime * 0.16 * (z - 1.5)) + z * 3.3;
        vec2 cell = floor(g); vec2 q = fract(g) - 0.5 - (vec2(rand(cell), rand(cell + 5.0)) - 0.5) * 0.7;
        all += step(0.6, rand(cell + 8.0)) * (1.0 - smoothstep(0.0, 0.15, length(q))) * (0.6 + 0.4 * sin(uTime * 1.3 + rand(cell) * 9.0));
      }
      float m = clamp(all * uAmount, 0.0, 1.0); return vec4(1.0 - (1.0 - c.rgb) * (1.0 - m * vec3(1.0, 0.92, 0.75)), max(c.a, m));
    }` },
  { id: 'bokeh', label: 'Soft lights', group: 'looks', amount: 0.5, words: 'bokeh circles glow night', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); vec3 light = vec3(0.0);
      for (int k = 0; k < 3; k++) {
        float z = float(k); float n = 2.6 + z * 1.4; vec2 g = uv * vec2(wide, 1.0) * n + vec2(sin(uTime * 0.2 + z), uTime * (0.12 + 0.05 * z)) + z * 11.0;
        vec2 cell = floor(g); vec2 q = fract(g) - 0.5; float size = 0.16 + 0.26 * rand(cell + 2.0);
        float disc = smoothstep(size, size - 0.05, length(q)) * (0.55 + 0.45 * smoothstep(size - 0.14, size, length(q)));
        light += disc * step(0.45, rand(cell)) * (0.5 + 0.5 * sin(uTime + rand(cell) * 9.0)) * mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.5, 0.65), rand(cell + 6.0));
      }
      light = min(light * 0.6 * uAmount, 1.0); return vec4(1.0 - (1.0 - c.rgb) * (1.0 - light), max(c.a, light.r));
    }` },
  { id: 'rain', label: 'Rain', group: 'looks', amount: 0.5, words: 'weather sad storm', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); c.rgb *= mix(vec3(1.0), vec3(0.78, 0.86, 0.95), uAmount); float drops = 0.0;
      for (int k = 0; k < 3; k++) {
        float z = float(k); vec2 g = vec2((uv.x + uv.y * 0.08) * wide * (26.0 + z * 16.0), uv.y * (1.6 + z * 0.5)); float col = floor(g.x);
        g.y -= uTime * (3.2 + 1.2 * rand(vec2(col, z))) + rand(vec2(col, z + 3.0)) * 9.0; vec2 f = fract(g);
        float on = step(rand(vec2(col, floor(g.y))), 0.18 + 0.4 * uAmount); drops += on * (1.0 - smoothstep(0.25, 0.5, abs(f.x - 0.5) * 2.2)) * smoothstep(0.55, 0.95, f.y) * (1.0 - smoothstep(0.97, 1.0, f.y)) * (0.5 - 0.1 * z);
      }
      float g = min(drops * (0.4 + 0.6 * uAmount), 1.0); return vec4(1.0 - (1.0 - c.rgb) * (1.0 - g * vec3(0.85, 0.93, 1.0)), max(c.a, g));
    }` },
  { id: 'snow', label: 'Snow', group: 'looks', amount: 0.5, words: 'winter weather cold', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); float all = 0.0;
      for (int k = 0; k < 5; k++) {
        float z = float(k); float n = 5.0 + z * 4.0; vec2 g = uv * vec2(wide, 1.0) * n + vec2(0.3 * sin(uTime * 0.7 + z * 2.0), -uTime * (1.3 + 0.35 * z)) + z * 5.7;
        vec2 cell = floor(g); vec2 q = fract(g) - 0.5 - (vec2(rand(cell), rand(cell + 5.0)) - 0.5) * 0.6;
        all += step(rand(cell + 8.0), 0.2 + 0.6 * uAmount) * (1.0 - smoothstep(0.03, 0.17, length(q))) * (0.95 - 0.13 * z);
      }
      float m = min(all, 1.0); return vec4(mix(c.rgb, vec3(1.0), m), max(c.a, m));
    }` },
  { id: 'waves', label: 'Wavy', group: 'looks', amount: 0.5, words: 'water ripple underwater', glsl: `
    vec4 effect(vec2 uv) { return tex(uv + vec2(sin(uv.y * 11.0 + uTime * 3.0) * 0.05, sin(uv.x * 9.0 + uTime * 2.4) * 0.025) * uAmount); }` },
  { id: 'heatHaze', label: 'Heat haze', group: 'looks', amount: 0.5, words: 'fire hot shimmer', glsl: `
    vec4 effect(vec2 uv) {
      vec2 p = vec2(uv.x * 16.0, uv.y * 9.0 + uTime * 2.2); vec2 d = vec2(noise(p) - 0.5, noise(p + 31.0) - 0.5) * vec2(0.028, 0.014) * uAmount;
      vec4 m = tex(uv + d); return vec4(tex(uv + d * 1.2).r, m.g, tex(uv + d * 0.8).b, m.a);
    }` },
  { id: 'mirror', label: 'Mirror', group: 'looks', amount: 1, words: 'reflect symmetry double', glsl: `
    vec4 effect(vec2 uv) { return mix(tex(uv), tex(vec2(0.5 - abs(uv.x - 0.5), uv.y)), step(0.5, uv.x) * uAmount); }` },
  { id: 'kaleido', label: 'Kaleidoscope', group: 'looks', amount: 0.6, words: 'pattern trippy', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(wide, 1.0); float part = 6.2832 / (4.0 + floor(uAmount * 8.0)); float a = atan(p.y, p.x) + uTime * 0.25;
      a = abs(mod(a, part) - part * 0.5); vec2 q = vec2(cos(a), sin(a)) * length(p); return tex(q / vec2(wide, 1.0) + 0.5);
    }` },
  { id: 'repeatTiles', label: 'Many copies', group: 'looks', amount: 0.5, words: 'motion tile repeat grid split screen tiles', glsl: `
    vec4 effect(vec2 uv) { float n = 2.0 + floor(uAmount * 3.99); return tex(fract(uv * n)); }` },
  { id: 'cinemaBars', label: 'Cinema bars', group: 'looks', amount: 0.5, words: 'movie black letterbox', glsl: `
    vec4 effect(vec2 uv) { float e = 0.26 * uAmount; float in_ = smoothstep(e - 0.001, e + 0.001, min(uv.y, 1.0 - uv.y)); vec4 c = tex(uv); return vec4(c.rgb * in_, max(c.a, 1.0 - in_)); }` },
];
