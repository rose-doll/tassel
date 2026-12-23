const FILM_TILT = `
    const float STEPS = 7.5;
    vec2 tilted(vec2 uv, float f, float s) {
      float wide = uRes.x / uRes.y, reach = 0.0105 * max(wide, 1.0 / wide) + 0.005;
      vec4 r = vec4(rand(vec2(f, 1.3)), rand(vec2(f, 5.9)), rand(vec2(f, 8.7)), rand(vec2(f, 3.1))) * 2.0 - 1.0;
      float a = r.x * s * (0.016 + 0.005 * r.y * (uv.y - 0.5) * 2.0);
      vec2 p = (uv - 0.5) * (1.0 - 2.0 * reach * s) * vec2(wide, 1.0);
      p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
      return p / vec2(wide, 1.0) + 0.5 + r.zw * 0.005 * s;
    }`;

export const HITS = [
  { id: 'filmJump', label: 'Jumpy film', group: 'hits', amount: 0.5, words: 'grain retro old film faded dust texture tilt shake stop motion', glsl: `${FILM_TILT}
    vec4 effect(vec2 uv) {
      float s = uAmount * 2.0, look = min(1.0, s), f = floor(uTime * STEPS), few = min(uRes.x, uRes.y);
      vec4 c = tex(tilted(uv, f, s));
      vec3 v = c.rgb / max(c.a, 0.001);
      v = mix(v, vec3(dot(v, vec3(0.299, 0.587, 0.114))), 0.3);
      v = v * (1.095 - 0.347 * v) + vec3(0.041, 0.012, 0.037);
      vec2 grid = sin(uv * uRes / few * 90.0 * 6.2832);
      v *= 1.0 - 0.035 * (grid.x + grid.y + 1.0) * smoothstep(180.0, 360.0, few);
      v += (rand(uv + f * 0.013) - 0.5) * 0.05;
      vec2 at = uv * uRes / few;
      for (int i = 0; i < 5; i++) {
        float n = float(i) * 7.0;
        vec2 d = at - vec2(rand(vec2(f, n + 0.4)), rand(vec2(n + 2.6, f))) * uRes / few;
        float turn = rand(vec2(f, n + 4.8)) * 6.2832;
        d = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * d * vec2(1.0, 2.4);
        float size = 0.002 + 0.007 * pow(rand(vec2(f, n + 6.2)), 3.0);
        float speck = 1.0 - smoothstep(size * 0.6, size, length(d) + (noise(at * 260.0) - 0.5) * size * 0.9);
        v *= 1.0 - 0.7 * speck * step(0.45, rand(vec2(n + 8.1, f)));
      }
      return vec4(mix(c.rgb, clamp(v, 0.0, 1.0) * c.a, look), c.a);
    }` },
  { id: 'wobble', label: 'Wobble', group: 'hits', amount: 0.5, words: 'jumpy film tilt shake stop motion drawing boil wiggle jitter', glsl: `${FILM_TILT}
    vec4 effect(vec2 uv) { return tex(tilted(uv, floor(uTime * STEPS), uAmount * 2.0)); }` },
  { id: 'jumpyFilm', label: 'Film slip', group: 'hits', amount: 0.6, words: 'grain super 8 flicker jitter old film roll retro bounce black line', glsl: `
    vec4 effect(vec2 uv) {
      float f = floor(uTime * 12.0); float kick = rand(vec2(f, 3.1));
      float jump = kick > 1.0 - 0.45 * uAmount ? (rand(vec2(f, 8.7)) - 0.5) * 0.9 * uAmount : 0.0;
      vec2 p = uv + vec2((rand(vec2(f, 1.3)) - 0.5) * 0.02, (rand(vec2(f, 5.9)) - 0.5) * 0.025) * uAmount; p.y += jump;
      float cell = fract(p.y); vec4 c = tex(vec2(p.x, cell));
      float line = jump == 0.0 ? 1.0 : smoothstep(0.0, 0.012, min(cell, 1.0 - cell) - 0.008);
      float scratch = step(0.9985, rand(vec2(floor(uv.x * 420.0), floor(f / 3.0)))) * step(0.3, rand(vec2(f, floor(uv.y * 6.0))));
      float flicker = 1.0 - 0.16 * uAmount * rand(vec2(f, 2.2));
      vec3 rgb = mix(c.rgb, c.rgb * vec3(1.06, 1.0, 0.88), uAmount) * flicker + scratch * 0.35 * uAmount * c.a;
      rgb += (rand(uv + f * 0.013) - 0.5) * 0.12 * uAmount * c.a;
      return vec4(clamp(rgb, 0.0, 1.0) * line, c.a);
    }` },
  { id: 'shake', label: 'Shake', group: 'hits', amount: 0.5, words: 'auto shake jitter handheld camera impact earthquake', glsl: `
    vec4 effect(vec2 uv) {
      float t = uTime * 13.0;
      vec2 d = vec2(noise(vec2(t, 1.7)) - 0.5, noise(vec2(4.3, t)) - 0.5) * 0.16 * uAmount;
      float a = (noise(vec2(t * 0.8, 9.1)) - 0.5) * 0.16 * uAmount;
      vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0) / (1.0 + 0.06 * uAmount);
      p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
      return tex(p / vec2(uRes.x / uRes.y, 1.0) + 0.5 + d);
    }` },
  { id: 'zoomHit', label: 'Zoom blur', group: 'hits', amount: 0.5, words: 'radial fast', glsl: `
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0);
      float j = rand(uv) / 16.0;
      for (int i = 0; i < 16; i++) sum += tex(0.5 + (uv - 0.5) * (1.0 - 0.45 * uAmount * (float(i) / 16.0 + j)));
      return sum / 16.0;
    }` },
  { id: 'pendulum', label: 'Pendulum', group: 'hits', amount: 0.5, words: 'oscillate wiggle swing sway play', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 sum = vec4(0.0); float reach = 0.42 * uAmount; float grow = 1.0 + 0.35 * uAmount;
      for (int i = 0; i < 10; i++) {
        float a = reach * sin((uTime + float(i) * 0.0035) * 3.4); vec2 p = (uv - vec2(0.5, -0.25)) * vec2(wide, 1.0);
        p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; vec2 q = p / vec2(wide, 1.0) + vec2(0.5, -0.25);
        sum += tex(0.5 + (q - 0.5) / grow);
      }
      return sum / 10.0;
    }` },
  { id: 'split', label: 'Colour split', group: 'hits', amount: 0.4, words: 'chromatic rgb chromatic aberration', glsl: `
    vec4 effect(vec2 uv) {
      vec2 d = vec2(0.045 * uAmount, 0.012 * uAmount * sin(uTime * 9.0));
      vec4 m = tex(uv); vec4 r = tex(uv + d); vec4 b = tex(uv - d);
      return vec4(r.r, m.g, b.b, max(m.a, max(r.a, b.a)));
    }` },
  { id: 'flash', label: 'Flash', group: 'hits', amount: 0.6, flashing: true, words: 'flicker white beat', glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); return vec4(mix(c.rgb, vec3(c.a), 0.95 * uAmount * uHit), c.a); }` },
  { id: 'zoomPulse', label: 'Zoom pulse', group: 'hits', amount: 0.5, words: 'bounce heartbeat punch', glsl: `
    vec4 effect(vec2 uv) {
      float k = 1.0 + 0.3 * uAmount * uHit; vec4 sum = vec4(0.0);
      for (int i = 0; i < 8; i++) sum += tex(0.5 + (uv - 0.5) / (k + float(i) * 0.01 * uAmount * uHit));
      return sum / 8.0;
    }` },
  { id: 'glitch', label: 'Glitch', group: 'hits', amount: 0.5, words: 'rgb broken', glsl: `
    vec4 effect(vec2 uv) {
      float step_ = floor(uTime * 14.0);
      float row = floor(uv.y * (8.0 + 20.0 * rand(vec2(step_, 2.0))));
      float on = step(1.0 - 0.55 * uAmount, rand(vec2(row, step_)));
      float d = (rand(vec2(step_, row)) - 0.5) * 0.28 * uAmount * on;
      vec4 m = tex(uv + vec2(d, 0.0));
      float s = 0.03 * uAmount * on;
      return vec4(tex(uv + vec2(d + s, 0.0)).r, m.g, tex(uv + vec2(d - s, 0.0)).b, m.a);
    }` },
  { id: 'impactFrame', label: 'Impact frame', group: 'hits', amount: 0.7, words: 'anime manga hit black white', flashing: true, glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 c = tex(uv); vec2 p = (uv - 0.5) * vec2(wide, 1.0); float s = floor(uTime * 12.0);
      float a = atan(p.y, p.x); float ray = noise(vec2(a * 14.0, s * 3.7)) * 0.7 + noise(vec2(a * 41.0, s)) * 0.3;
      float burst = step(0.62 - 0.35 * smoothstep(0.15, 0.6, length(p)), ray) * smoothstep(0.16, 0.34, length(p));
      float ink = step(0.42, luma(c.rgb)); float flip = mod(s, 2.0);
      float v = mix(ink, 1.0 - ink, flip); v = mix(v, flip, burst);
      return vec4(mix(c.rgb, vec3(v) * max(c.a, burst), uAmount), max(c.a, burst * uAmount));
    }` },
  { id: 'turnShake', label: 'Turning shake', group: 'hits', amount: 0.5, words: 'auto shake jitter rotate camera impact', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 sum = vec4(0.0);
      for (int i = 0; i < 8; i++) {
        float t = uTime + float(i) * 0.004; float a = (noise(vec2(t * 11.0, 4.0)) - 0.5) * 0.55 * uAmount;
        vec2 d = vec2(noise(vec2(t * 9.0, 1.0)) - 0.5, noise(vec2(2.0, t * 9.0)) - 0.5) * 0.12 * uAmount;
        vec2 p = (uv - 0.5) * vec2(wide, 1.0) / (1.0 + 0.2 * uAmount); p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
        sum += tex(p / vec2(wide, 1.0) + 0.5 + d);
      }
      return sum / 8.0;
    }` },
  { id: 'shockwave', label: 'Shockwave', group: 'hits', amount: 0.5, words: 'ripple boom bass', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(wide, 1.0); float r = length(p); float beat = fract(uTime * 1.1);
      float ring = beat * 1.3; float off = r - ring; float push = exp(-off * off * 160.0) * sin(off * 26.0) * (1.0 - beat);
      vec2 d = p / max(r, 0.001) / vec2(wide, 1.0) * push * 0.3 * uAmount;
      vec4 m = tex(uv - d); return vec4(tex(uv - d * 1.25).r, m.g, tex(uv - d * 0.75).b, m.a);
    }` },
  { id: 'sideBlur', label: 'Speed blur', group: 'hits', amount: 0.5, words: 'motion blur motion directional whip fast', glsl: `
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0); float j = rand(uv);
      for (int i = 0; i < 20; i++) sum += tex(uv + vec2(((float(i) + j) / 20.0 - 0.5) * 0.4 * uAmount, 0.0));
      return sum / 20.0;
    }` },
  { id: 'spinBlur', label: 'Spin blur', group: 'hits', amount: 0.5, words: 'rotate radial', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec4 sum = vec4(0.0); float j = rand(uv); vec2 p = (uv - 0.5) * vec2(wide, 1.0);
      for (int i = 0; i < 20; i++) {
        float a = ((float(i) + j) / 20.0 - 0.5) * 0.7 * uAmount;
        sum += tex(mat2(cos(a), -sin(a), sin(a), cos(a)) * p / vec2(wide, 1.0) + 0.5);
      }
      return sum / 20.0;
    }` },
  { id: 'bulge', label: 'Bulge', group: 'hits', amount: 0.5, words: 'fisheye lens bass', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(wide, 1.0); float r = length(p) / (0.62 * max(wide, 1.0));
      float k = 1.0 - 0.55 * uAmount * (1.0 - smoothstep(0.0, 1.0, r)); return tex(p * k / vec2(wide, 1.0) + 0.5);
    }` },
  { id: 'ghosts', label: 'Ghost trail', group: 'hits', amount: 0.5, words: 'echo double dizzy', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec4 sum = c; float total = 1.0;
      vec2 dir = vec2(cos(uTime * 1.7), sin(uTime * 2.3)) * 0.05 * uAmount;
      for (int i = 1; i < 6; i++) { float w = 1.0 - float(i) / 6.0; float k = 1.0 - 0.035 * float(i) * uAmount;
        sum += tex(0.5 + (uv - 0.5) * k + dir * float(i)) * w; total += w; }
      return mix(c, max(c, sum / total * 1.25), min(1.0, uAmount * 1.6));
    }` },
  { id: 'swirl', label: 'Swirl', group: 'hits', amount: 0.5, words: 'twist spiral', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(wide, 1.0); float a = 5.0 * uAmount * pow(max(0.0, 1.0 - length(p) / (0.7 * max(wide, 0.8))), 2.0);
      return tex(mat2(cos(a), -sin(a), sin(a), cos(a)) * p / vec2(wide, 1.0) + 0.5);
    }` },
  { id: 'slices', label: 'Sliced', group: 'hits', amount: 0.5, words: 'cut strips glitch', glsl: `
    vec4 effect(vec2 uv) {
      float s = floor(uTime * 6.0); float row = floor(uv.y * 9.0 + rand(vec2(s, 1.0)));
      float d = (rand(vec2(row, s)) - 0.5) * 0.5 * uAmount * step(0.45, rand(vec2(s, row + 7.0)));
      return tex(uv + vec2(d, 0.0));
    }` },
  { id: 'pixelate', label: 'Pixels', group: 'hits', amount: 0.4, words: 'mosaic retro game block', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y; float across = mix(160.0, 14.0, pow(uAmount, 0.5)); vec2 grid = vec2(across, across / wide);
      return tex((floor(uv * grid) + 0.5) / grid);
    }` },
  { id: 'strobe', label: 'Blackout flash', group: 'hits', amount: 0.6, words: 'flicker strobe dark beat', flashing: true, glsl: `
    vec4 effect(vec2 uv) { vec4 c = tex(uv); return vec4(c.rgb * (1.0 - uAmount * step(0.5, fract(uTime * 4.0))), c.a); }` },
];
