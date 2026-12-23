import { bindTexture, createTarget, createTexture, drawPass, openContext, uploadSource } from '../src/render/glToolkit.js';
import { createPassLibrary } from '../src/render/passLibrary.js';
import { setEffect } from '../src/render/effectSettings.js';
import { loadTransitions } from '../src/render/transitionCollection.js';
import { EFFECTS, EFFECT_GROUPS, FILTER_FAMILIES, FILTER_LIST, NEUTRAL, POPULAR_EFFECTS, POPULAR_FILTERS, findEffect } from '../src/config/effects.js';
import { BLEND_MODES } from '../src/config/blendModes.js';
import { POPULAR_TRANSITIONS, TRANSITIONS } from '../src/config/transitions.js';
import { searchOptions } from '../src/core/optionSearch.js';
import { clearOfStars, starReach } from '../src/ui/timelineItems.js';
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

const MOMENTS = [0.02, 0.12, 1.3];
function drawn(effect, amount, time = 1.3) {
  const pixels = new Uint8Array(SIDE * SIDE * 4);
  drawPass(gl, passes.effect(effect.id), target, size, (at) => setEffect(gl, at, { texture, size, time, effect, amount }));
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
const NEEDS_MORE = new Set(['sticker', 'colourOutline', 'aura', 'dropShadow', 'longShadow', 'paperCutout', 'cutGreen', 'cutColour', 'strobe', 'shockwave', 'zoomPulse', 'sharpen', 'rainbowOutline', 'doubleOutline', 'neonOutline', 'strobeLight', 'blinds', 'lensColour']);
EFFECTS.forEach((effect) => test(`effect ${effect.id} draws`, () => {
  const sliding = EFFECT_GROUPS.find(({ id }) => id === effect.group).sliders;
  const changed = Math.max(...MOMENTS.map((time) => apart(drawn(effect, sliding ? 0.95 : 0.8, time), plain)));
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
test('every filter sits in a family, and the first ones shown exist', () => {
  const families = new Set(FILTER_FAMILIES.map(({ id }) => id));
  same(FILTER_LIST.filter(({ group }) => !families.has(group)).map(({ id }) => id), []);
  same(POPULAR_FILTERS.filter((id) => !FILTER_LIST.some((filter) => filter.id === id)), []);
  same(new Set(FILTER_LIST.map(({ label }) => label)).size, FILTER_LIST.length);
});
test('filters are found by the words people use', () => {
  const found = (typed) => searchOptions(FILTER_LIST, typed);
  same(['vhs', 'aesthetic', 'vintage', 'anime'].filter((typed) => found(typed).length < 2), []);
  same(['sepia', 'instant', 'oldPhoto', 'faded'].filter((id) => !found('vintage').some((one) => one.id === id)), []);
  same(found('b&w').filter(({ group }) => !['ink', 'oneColour'].includes(group)).map(({ id }) => id), []);
});
test('stars close together or beside an edge share the space to press them', () => {
  same([starReach([60], 0, 120), starReach([0, 10], 0, 120), starReach([0, 10], 1, 120), starReach([40, 42], 1, 42)], [[15, 15], [4, 5], [5, 15], [4, 4]]);
});

test('the length of a clip is written beside its stars, not over them', () => {
  same([clearOfStars([], 200), clearOfStars([0], 200), clearOfStars([0, 60], 200), clearOfStars([100], 200), clearOfStars([0], 40)], [4, 13, 73, 4, null]);
});
test('the newer effects do nothing at no strength', () => {
  same(EFFECTS.filter((effect) => effect.fadesIn && MOMENTS.some((time) => apart(drawn(effect, 0, time), plain) > 0.5)).map(({ id }) => id), []);
});
test('a filter at nothing leaves the picture alone, and see-through parts stay see-through', () => {
  same(FILTER_LIST.filter((filter) => apart(drawn(filter, 0), plain) > 1).map(({ id }) => id), []);
  const holed = Object.assign(document.createElement('canvas'), size);
  const holedTexture = createTexture(gl);
  uploadSource(gl, holedTexture, holed);
  same(FILTER_LIST.filter((filter) => {
    const pixels = new Uint8Array(SIDE * SIDE * 4);
    drawPass(gl, passes.effect(filter.id), target, size, (at) => setEffect(gl, at, { texture: holedTexture, size, time: 1.3, effect: filter, amount: 1 }));
    gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels.some((value) => value > 0);
  }).map(({ id }) => id), []);
});
report();
