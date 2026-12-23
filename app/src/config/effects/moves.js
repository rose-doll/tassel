const TURN = `
    float wide() { return uRes.x / uRes.y; }
    vec2 moved(vec2 uv, vec2 by, float turn, float grow) {
      vec2 p = (uv - 0.5 - by) * vec2(wide(), 1.0) / grow; p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p;
      return p / vec2(wide(), 1.0) + 0.5;
    }`;

export const MOVES = [
  { id: 'quake', label: 'Quake', group: 'hits', amount: 0.5, words: 'big strong shake earthquake blur heavy impact', glsl: `${TURN}
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 8; i++) {
        float t = (uTime - float(i) * 0.0022) * 17.0; vec2 by = (vec2(noise(vec2(t, 1.3)), noise(vec2(7.1, t))) - 0.5) * vec2(0.20, 0.26) * uAmount;
        sum += tex(moved(uv, by, (noise(vec2(t * 0.7, 3.9)) - 0.5) * 0.22 * uAmount, 1.0 + 0.16 * uAmount));
      }
      return sum / 8.0;
    }` },
  { id: 'jolt', label: 'Up and down shake', group: 'hits', amount: 0.5, words: 'vertical bounce jump shake', glsl: `
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 9; i++) { float t = uTime - float(i) * 0.0035; sum += tex(uv + vec2(0.0, 0.11 * uAmount * sin(t * 47.0) * (0.45 + 0.55 * noise(vec2(t * 6.0, 2.0))))); }
      return sum / 9.0;
    }` },
  { id: 'sideShake', label: 'Side shake', group: 'hits', amount: 0.5, words: 'horizontal left right shake fast', glsl: `
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 9; i++) { float t = uTime - float(i) * 0.0035; sum += tex(uv + vec2(0.13 * uAmount * sin(t * 43.0) * (0.45 + 0.55 * noise(vec2(t * 6.0, 5.0))), 0.0)); }
      return sum / 9.0;
    }` },
  { id: 'heartbeat', label: 'Heartbeat', group: 'hits', amount: 0.5, words: 'pulse double beat love zoom', glsl: `
    vec4 effect(vec2 uv) {
      float t = fract(uTime * 1.1), beat = exp(-squared((t - 0.10) * 13.0)) + 0.65 * exp(-squared((t - 0.32) * 13.0)); vec4 sum = vec4(0.0);
      for (int i = 0; i < 6; i++) sum += tex(0.5 + (uv - 0.5) / (1.0 + 0.30 * uAmount * beat * (1.0 - 0.07 * float(i))));
      vec4 c = sum / 6.0; float rim = smoothstep(0.35, 0.85, length(uv - 0.5) * 1.2); return vec4(mix(c.rgb, vec3(0.75, 0.02, 0.10) * c.a, rim * beat * 0.55 * uAmount), c.a);
    }` },
  { id: 'stretchHit', label: 'Stretch hit', group: 'hits', amount: 0.5, words: 'elastic rubber tall snap squash', glsl: `
    vec4 effect(vec2 uv) {
      float t = fract(uTime * 1.4), s = exp(-t * 5.0) * cos(t * 24.0) * uAmount; vec2 p = uv - 0.5; p *= vec2(1.0 + 0.5 * s, 1.0 - 0.38 * s); return tex(p * (1.0 - 0.10 * uAmount) + 0.5);
    }` },
  { id: 'swing3d', label: '3D swing', group: 'hits', amount: 0.5, words: 'perspective tilt turn card flip depth', glsl: `
    vec4 effect(vec2 uv) {
      float wide = uRes.x / uRes.y, side = 0.95 * uAmount * sin(uTime * 2.4), nod = 0.45 * uAmount * sin(uTime * 1.7 + 1.0); vec2 p = (uv - 0.5) * vec2(wide, 1.0); float grow = 1.0 + 0.30 * uAmount; p /= grow;
      vec3 across = vec3(cos(side), 0.0, -sin(side)), down = vec3(sin(side) * sin(nod), cos(nod), cos(side) * sin(nod)), out3 = cross(across, down); vec3 eye = vec3(0.0, 0.0, -1.7), way = normalize(vec3(p, 1.7)); float far = -dot(eye, out3) / dot(way, out3); vec3 at = eye + way * far; vec2 q = vec2(dot(at, across), dot(at, down)) / vec2(wide, 1.0) + 0.5;
      vec4 c = tex(q); return vec4(c.rgb * (1.0 - 0.30 * abs(sin(side)) * smoothstep(-0.5, 0.6, (q.x - 0.5) * sign(side))), c.a);
    }` },
  { id: 'slowPush', label: 'Slow zoom in', group: 'hits', amount: 0.5, words: 'push camera dramatic smooth ken burns', glsl: `
    vec4 effect(vec2 uv) { return tex(0.5 + (uv - 0.5) / (1.0 + 0.75 * uAmount * (1.0 - exp(-uTime * 0.28)))); }` },
  { id: 'camDrift', label: 'Handheld camera', group: 'hits', amount: 0.5, words: 'float drift soft natural movement smooth', glsl: `${TURN}
    vec4 effect(vec2 uv) {
      float t = uTime * 0.8; vec2 by = (vec2(noise(vec2(t, 2.0)) + 0.4 * noise(vec2(t * 2.7, 5.0)), noise(vec2(8.0, t)) + 0.4 * noise(vec2(3.0, t * 2.7))) - 0.7) * 0.11 * uAmount; return tex(moved(uv, by, (noise(vec2(t * 0.8, 6.0)) - 0.5) * 0.10 * uAmount, 1.0 + 0.20 * uAmount));
    }` },
  { id: 'fullSpin', label: 'Full spin', group: 'hits', amount: 0.5, words: 'rotate whirl turn around fast 360', glsl: `${TURN}
    vec4 effect(vec2 uv) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 14; i++) { float t = fract(max(0.0, uTime - float(i) * 0.0024) * 0.9), go = 1.0 - pow(1.0 - min(t * 1.8, 1.0), 4.0); sum += tex(moved(uv, vec2(0.0), go * 6.2831853, 1.0 + 1.1 * uAmount * sin(min(t * 1.8, 1.0) * 3.14159))); }
      return sum / 14.0;
    }` },
  { id: 'lensPunch', label: 'Lens punch', group: 'hits', amount: 0.5, words: 'pinch fisheye hit bass drop warp', glsl: `
    vec4 effect(vec2 uv) {
      vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float k = uHit * uAmount * 1.5, far = length(p); vec4 c = vec4(0.0);
      for (int i = 0; i < 3; i++) { float part = 1.0 + (float(i) - 1.0) * 0.10; vec2 q = p * (1.0 - k * part * exp(-far * far * 5.0) * 0.62) / vec2(uRes.x / uRes.y, 1.0) + 0.5; vec4 s = tex(q); c[i] = s[i]; c.a = max(c.a, s.a); }
      return c;
    }` },
  { id: 'rippleHit', label: 'Water ripple', group: 'hits', amount: 0.5, words: 'drop wave rings water circle', glsl: `
    vec4 effect(vec2 uv) {
      vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0); float far = length(p), t = fract(uTime * 0.8), front = t * 1.7, ring = sin((far - front) * 46.0) * exp(-squared((far - front) * 6.5)) * (1.0 - t); vec2 way = p / max(far, 0.001) / vec2(uRes.x / uRes.y, 1.0); vec4 c = tex(uv + way * ring * 0.075 * uAmount); return vec4(min(c.rgb + ring * 0.28 * uAmount * c.a, c.a), c.a);
    }` },
  { id: 'doubleVision', label: 'Double vision', group: 'hits', amount: 0.5, words: 'dizzy drunk two copies blur sway', glsl: `
    vec4 effect(vec2 uv) {
      vec2 by = vec2(sin(uTime * 2.1), 0.45 * sin(uTime * 3.3 + 1.0)) * 0.085 * uAmount; float grow = 0.03 * uAmount * sin(uTime * 1.6); vec4 a = tex(0.5 + (uv - 0.5) * (1.0 - grow) + by), b = tex(0.5 + (uv - 0.5) * (1.0 + grow) - by), c = tex(uv); return a * 0.36 + b * 0.36 + c * 0.28;
    }` },
  { id: 'colourOrbit', label: 'Colour orbit', group: 'hits', amount: 0.5, words: 'rgb split chromatic rotate glitch 3d', glsl: `
    vec4 effect(vec2 uv) {
      vec4 c = vec4(0.0); vec2 ratio = vec2(uRes.y / uRes.x, 1.0);
      for (int i = 0; i < 3; i++) { float a = uTime * 4.5 + float(i) * 2.0944; vec4 s = tex(uv + vec2(cos(a), sin(a)) * ratio * 0.026 * uAmount * (0.6 + 0.8 * uHit)); c[i] = s[i]; c.a = max(c.a, s.a); }
      return c;
    }` },
  { id: 'stackedStrips', label: 'Three screens', group: 'hits', amount: 0.5, words: 'split triple panel copies stack tiktok', glsl: `
    vec4 effect(vec2 uv) {
      float row = floor(uv.y * 3.0), y = fract(uv.y * 3.0), slip = (row - 1.0) * 0.22 * uAmount * sin(uTime * 2.6); vec4 c = tex(vec2(uv.x * 0.92 + 0.04 + slip, 0.5 + (y - 0.5) * 0.36)); float line = smoothstep(0.0, 0.012, min(y, 1.0 - y)); return vec4(c.rgb * mix(1.0, line, step(0.5, row + 1.0)), c.a);
    }` },
  { id: 'blockShift', label: 'Block shift', group: 'hits', amount: 0.5, words: 'mosaic squares glitch grid pieces', glsl: `
    vec4 effect(vec2 uv) {
      vec2 grid = floor(vec2(6.0, 6.0 * uRes.y / uRes.x)), cell = floor(uv * grid); float beat = floor(uTime * 8.0), on = step(1.0 - 0.75 * uAmount, rand(cell + beat)); vec2 by = (vec2(rand(cell + beat + 3.0), rand(cell + beat + 7.0)) - 0.5) * 0.35 * uAmount * on; vec4 a = tex(uv + by), b = tex(uv + by * 1.18); return vec4(a.r, b.gb, max(a.a, b.a));
    }` },
];
