import { blendRule } from '../config/blendModes.js';
import { findEffect } from '../config/effects.js';
import { findOverlay } from '../config/overlays.js';
import { findTransition } from '../config/transitions.js';
import { createProgram } from './glToolkit.js';
import { OVERLAY_TOOLS } from './overlayTools.js';
import { collectedTransition } from './transitionCollection.js';

const HEAD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform vec2 uRes; uniform float uTime, uAmount, uHit, uProgress; uniform vec3 uColour;
float squared(float x) { return x * x; }
float rand(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(rand(i), rand(i + vec2(1, 0)), f.x), mix(rand(i + vec2(0, 1)), rand(i + vec2(1, 1)), f.x), f.y);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
`;

const LAYER = `${HEAD}
uniform sampler2D uTex; uniform mat3 uFrom, uTo; uniform bool uMirror; uniform int uSteps; uniform vec4 uCrop;
vec4 pick(vec2 uv) {
  vec2 soft = max(fwidth(uv), vec2(1e-5));
  if (uMirror) return texture(uTex, uCrop.xy + (1.0 - abs(1.0 - mod(uv, 2.0))) * uCrop.zw);
  vec2 inside = smoothstep(vec2(0.0), soft, uv) * smoothstep(vec2(0.0), soft, 1.0 - uv);
  return texture(uTex, uCrop.xy + clamp(uv, 0.0, 1.0) * uCrop.zw) * inside.x * inside.y;
}
void main() {
  vec3 p = vec3(vUv * uRes, 1.0); vec4 sum = vec4(0.0);
  vec2 a = (uFrom * p).xy, b = (uTo * p).xy;
  float j = uSteps > 1 ? rand(vUv) : 0.0;
  for (int i = 0; i < uSteps; i++) sum += pick(mix(a, b, (float(i) + j) / float(uSteps)));
  outColor = sum * uAmount / float(uSteps);
}`;

const COPY = `${HEAD}
uniform sampler2D uTex;
void main() { outColor = texture(uTex, vUv) * uAmount; }`;

const blendSource = (rule) => `${HEAD}
uniform sampler2D uTex, uNext;
void main() {
  vec4 top = texture(uTex, vUv) * uAmount, below = texture(uNext, vUv);
  vec3 over = clamp(top.rgb / max(top.a, 0.001), 0.0, 1.0), under = clamp(below.rgb / max(below.a, 0.001), 0.0, 1.0);
  vec3 mixed = clamp(${rule}, 0.0, 1.0);
  outColor = vec4(top.rgb * (1.0 - below.a) + below.rgb * (1.0 - top.a) + mixed * top.a * below.a, top.a + below.a - top.a * below.a);
}`;

const FULL_FROM = '0.04';
const effectSource = ({ glsl, fadesIn }) => `${HEAD}
uniform sampler2D uTex;
vec4 tex(vec2 uv) { return texture(uTex, uv); }
${glsl}
void main() { outColor = ${fadesIn ? `mix(tex(vUv), effect(vUv), clamp(uAmount / ${FULL_FROM}, 0.0, 1.0))` : 'effect(vUv)'}; }`;

const overlaySource = (glsl) => `${HEAD}${OVERLAY_TOOLS}
${glsl}
void main() { outColor = overlay(vUv); }`;

const transitionSource = (glsl) => `${HEAD}
uniform sampler2D uTex, uNext;
vec4 from(vec2 uv) { return texture(uTex, uv); }
vec4 to(vec2 uv) { return texture(uNext, uv); }
${glsl}
void main() { outColor = transition(vUv); }`;

const collectedSource = (code) => `#version 300 es
precision highp float; precision highp int;
in vec2 vUv; out vec4 outColor;
uniform vec2 uRes; uniform float uProgress; uniform sampler2D uTex, uNext;
float progress, ratio;
vec4 getFromColor(vec2 uv) { return vec4(texture(uTex, clamp(vec2(uv.x, 1.0 - uv.y), 0.0, 1.0)).rgb, 1.0); }
vec4 getToColor(vec2 uv) { return vec4(texture(uNext, clamp(vec2(uv.x, 1.0 - uv.y), 0.0, 1.0)).rgb, 1.0); }
${code}
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y); progress = uProgress; ratio = uRes.x / uRes.y;
  outColor = progress <= 0.0 ? getFromColor(uv) : progress >= 1.0 ? getToColor(uv) : vec4(clamp(transition(uv).rgb, 0.0, 1.0), 1.0);
}`;

export function createPassLibrary(gl, { most = Infinity } = {}) {
  const passes = new Map();
  const remember = (id, source) => {
    const pass = passes.get(id) ?? createProgram(gl, source);
    passes.delete(id);
    passes.set(id, pass);
    if (passes.size > most) {
      const [[oldest, { program }]] = passes;
      gl.deleteProgram(program);
      passes.delete(oldest);
    }
    return pass;
  };
  return {
    has: (kind, id) => passes.has(`${kind}:${id}`),
    layer: () => remember('layer', LAYER),
    copy: () => remember('copy', COPY),
    blend(id) {
      const rule = blendRule(id);
      return rule ? remember(`blend:${id}`, blendSource(rule)) : null;
    },
    effect(id) {
      const effect = findEffect(id);
      return effect ? remember(`effect:${id}`, effectSource(effect)) : null;
    },
    overlay(id) {
      const overlay = findOverlay(id);
      return overlay ? remember(`overlay:${id}`, overlaySource(overlay.glsl)) : null;
    },
    transition(id) {
      const own = findTransition(id);
      const collected = own ? null : collectedTransition(id);
      if (own || collected) return remember(`transition:${id}`, own ? transitionSource(own.glsl) : collectedSource(collected.code));
      return remember('transition:fade', transitionSource(findTransition('fade').glsl));
    },
    forget: () => passes.clear(),
    destroy() {
      passes.forEach(({ program }) => gl.deleteProgram(program));
      passes.clear();
    },
  };
}
