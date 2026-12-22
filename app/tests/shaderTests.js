import { bindTexture, createTarget, createTexture, drawPass, openContext, uploadSource } from '../src/render/glToolkit.js';
import { createPassLibrary } from '../src/render/passLibrary.js';
import { setEffect } from '../src/render/effectSettings.js';
import { loadTransitions } from '../src/render/transitionCollection.js';
import { EFFECTS, EFFECT_GROUPS, NEUTRAL, POPULAR_EFFECTS, findEffect } from '../src/config/effects.js';
import { BLEND_MODES } from '../src/config/blendModes.js';
import { POPULAR_TRANSITIONS, TRANSITIONS } from '../src/config/transitions.js';
import { same, test, report } from './testRunner.js';

const SIDE = 48;
const size = { width: SIDE, height: SIDE };
const gl = openContext(document.createElement('canvas'));
const passes = createPassLibrary(gl);
const picture = Object.assign(document.createElement('canvas'), size);
const ink = picture.getContext('2d');
['#c8323c', '#2f6b55', '#e0ac4c', '#f4efe6'].forEach((colour, i) => { ink.fillStyle = colour; ink.fillRect((i % 2) * 24, Math.floor(i / 2) * 24, 24, 24); });
const texture = createTexture(gl);
uploadSource(gl, texture, picture);
const target = createTarget(gl, SIDE, SIDE);

function drawn(effect, amount) {
  const pixels = new Uint8Array(SIDE * SIDE * 4);
  drawPass(gl, passes.effect(effect.id), target, size, (at) => setEffect(gl, at, { texture, size, time: 1.3, effect, amount }));
  gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  return pixels;
}
const plain = (() => {
  const pixels = new Uint8Array(SIDE * SIDE * 4);
  drawPass(gl, passes.copy(), target, size, (at) => { bindTexture(gl, 0, at('uTex'), texture); gl.uniform1f(at('uAmount'), 1); });
  gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  return pixels;
})();
const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

test('layer pass compiles', () => passes.layer());
test('copy pass compiles', () => passes.copy());
BLEND_MODES.forEach(({ id }) => test(`blend ${id} compiles`, () => passes.blend(id)));
const NEEDS_MORE = new Set(['sticker', 'colourOutline', 'aura', 'dropShadow', 'longShadow', 'paperCutout', 'cutGreen', 'cutColour', 'strobe', 'shockwave', 'zoomPulse', 'sharpen']);
EFFECTS.forEach((effect) => test(`effect ${effect.id} draws`, () => {
  const sliding = EFFECT_GROUPS.find(({ id }) => id === effect.group).sliders;
  const changed = apart(drawn(effect, sliding ? 0.95 : 0.8), plain);
  if (changed < 0.4 && !NEEDS_MORE.has(effect.id)) throw new Error(`changes nothing (${changed.toFixed(2)})`);
  if (sliding && apart(drawn(effect, NEUTRAL), plain) > 0.6) throw new Error('changes the picture at rest');
  same(gl.getError(), 0);
}));
TRANSITIONS.forEach(({ id }) => test(`transition ${id} compiles`, () => passes.transition(id)));
test('names and popular choices all exist, once each', async () => {
  const { transitions, groups } = await loadTransitions();
  const every = [...TRANSITIONS, ...transitions];
  same([new Set(every.map(({ id }) => id)).size, new Set(EFFECTS.map(({ id }) => id)).size], [every.length, EFFECTS.length]);
  same([POPULAR_EFFECTS.filter((id) => !findEffect(id)), POPULAR_TRANSITIONS.filter((id) => !every.some((one) => one.id === id))], [[], []]);
  same(every.filter(({ group }) => !groups.some(({ id }) => id === group)).map(({ id }) => id), []);
});
report();
