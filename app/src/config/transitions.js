const WHIP = (axis) => `
    vec4 transition(vec2 uv) {
      float e = smoothstep(0.0, 1.0, uProgress); vec2 dir = ${axis};
      float speed = sin(uProgress * 3.14159) * 0.35; vec4 sum = vec4(0.0);
      for (int i = 0; i < 14; i++) {
        vec2 p = uv + dir * (e + speed * (float(i) / 14.0 - 0.5));
        vec2 cell = p * abs(dir); float past = max(cell.x, cell.y) + min(0.0, min(cell.x, cell.y));
        sum += (past >= 1.0 || past < 0.0) ? to(fract(p)) : from(fract(p));
      }
      return sum / 14.0;
    }`;

export const POPULAR_TRANSITIONS = ['fade', 'zoom', 'WhipPan', 'flash', 'CameraShake', 'spin', 'glitch', 'FilmBurn', 'ImpactFrames', 'dip', 'CrossZoom', 'SpeedLines', 'whipUp', 'SlashSplit', 'DreamyZoom'];

export const TRANSITIONS = [
  { id: 'fade', label: 'Fade', group: 'soft', glsl: `
    vec4 transition(vec2 uv) { return mix(from(uv), to(uv), smoothstep(0.0, 1.0, uProgress)); }` },
  { id: 'zoom', label: 'Zoom through', group: 'zoom', glsl: `
    vec4 transition(vec2 uv) {
      float e = smoothstep(0.0, 1.0, uProgress); vec4 sum = vec4(0.0); float j = rand(uv) / 14.0;
      float blur = sin(uProgress * 3.14159) * 0.4;
      for (int i = 0; i < 14; i++) {
        float k = 1.0 - blur * (float(i) / 14.0 + j); vec2 c = (uv - 0.5) * k;
        sum += mix(from(0.5 + c / (1.0 + 2.0 * e)), to(0.5 + c * (1.0 + 1.0 * (1.0 - e))), smoothstep(0.35, 0.65, uProgress));
      }
      return sum / 14.0;
    }` },
  { id: 'whipLeft', label: 'Whip left', group: 'zoom', glsl: WHIP('vec2(1.0, 0.0)') },
  { id: 'whipUp', label: 'Whip up', group: 'zoom', glsl: WHIP('vec2(0.0, 1.0)') },
  { id: 'spin', label: 'Spin', group: 'zoom', glsl: `
    vec2 turn(vec2 uv, float a) {
      float r = uRes.x / uRes.y; vec2 p = (uv - 0.5) * vec2(r, 1.0);
      return mat2(cos(a), -sin(a), sin(a), cos(a)) * p / vec2(r, 1.0) + 0.5;
    }
    vec4 transition(vec2 uv) {
      float e = smoothstep(0.0, 1.0, uProgress); float s = sin(uProgress * 3.14159) * 0.5; vec4 sum = vec4(0.0);
      for (int i = 0; i < 14; i++) {
        float b = s * (float(i) / 14.0 - 0.5);
        sum += uProgress < 0.5 ? from(turn(uv, e * 3.14159 + b)) : to(turn(uv, (e - 1.0) * 3.14159 + b));
      }
      return sum / 14.0;
    }` },
  { id: 'flash', label: 'Flash', group: 'light', flashing: true, glsl: `
    vec4 transition(vec2 uv) {
      vec4 c = uProgress < 0.5 ? from(uv) : to(uv); float f = 1.0 - abs(uProgress * 2.0 - 1.0);
      return mix(c, vec4(1.0, 0.98, 0.94, 1.0), f * f);
    }` },
  { id: 'dip', label: 'Through black', group: 'soft', glsl: `
    vec4 transition(vec2 uv) {
      vec4 c = uProgress < 0.5 ? from(uv) : to(uv);
      return mix(c, vec4(0.0, 0.0, 0.0, 1.0), 1.0 - smoothstep(0.0, 1.0, abs(uProgress * 2.0 - 1.0)));
    }` },
  { id: 'glitch', label: 'Glitch', group: 'glitch', glsl: `
    vec4 transition(vec2 uv) {
      float power = sin(uProgress * 3.14159); float s = floor(uProgress * 12.0); float row = floor(uv.y * 14.0);
      vec2 p = uv + vec2((rand(vec2(row, s)) - 0.5) * 0.35 * power, 0.0); vec2 d = vec2(0.035 * power, 0.0);
      bool next = rand(vec2(row * 1.7, s + 4.0)) < smoothstep(0.2, 0.8, uProgress);
      return next ? vec4(to(p + d).r, to(p).g, to(p - d).b, 1.0) : vec4(from(p + d).r, from(p).g, from(p - d).b, 1.0);
    }` },
  { id: 'patch', label: 'Diagonal sweep', group: 'wipes', glsl: `
    vec4 transition(vec2 uv) {
      float d = uv.x * 0.6 + uv.y * 0.4; float edge = mix(-0.08, 1.08, smoothstep(0.0, 1.0, uProgress));
      vec4 c = mix(to(uv), from(uv), smoothstep(edge - 0.004, edge + 0.004, d));
      float line = (1.0 - smoothstep(0.026, 0.03, abs(d - edge))); return mix(c, vec4(0.49, 0.10, 0.13, 1.0), line);
    }` },
  { id: 'circle', label: 'Circle', group: 'wipes', glsl: `
    vec4 transition(vec2 uv) {
      vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float reach = length(vec2(uRes.x / uRes.y, 1.0)) * 0.52;
      float r = reach * smoothstep(0.0, 1.0, uProgress);
      return mix(to(uv), from(uv), smoothstep(r - 0.01, r + 0.01, length(p)));
    }` },
  { id: 'ink', label: 'Ink bloom', group: 'paper', glsl: `
    vec4 transition(vec2 uv) {
      float n = noise(uv * 5.0) * 0.6 + noise(uv * 13.0) * 0.3 + noise(uv * 31.0) * 0.1;
      float e = mix(-0.15, 1.15, uProgress); vec4 c = mix(to(uv), from(uv), smoothstep(e - 0.02, e + 0.02, n));
      float rim = (1.0 - smoothstep(0.0, 0.09, abs(n - e))); return vec4(c.rgb * (1.0 - 0.7 * rim), 1.0);
    }` },
];

export const findTransition = (id) => TRANSITIONS.find((transition) => transition.id === id);
