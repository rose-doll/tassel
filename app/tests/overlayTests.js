import { createTarget, drawPass, openContext } from '../src/render/glToolkit.js';
import { createPassLibrary } from '../src/render/passLibrary.js';
import { createSceneRenderer } from '../src/render/sceneRenderer.js';
import { setOverlay } from '../src/render/effectSettings.js';
import { BLEND_MODES } from '../src/config/blendModes.js';
import { EFFECTS } from '../src/config/effects.js';
import { TRANSITIONS } from '../src/config/transitions.js';
import { OVERLAY_GROUPS, OVERLAY_LIST, POPULAR_OVERLAYS, findOverlay } from '../src/config/overlays.js';
import { mergeFavourites } from '../src/core/choiceMerging.js';
import { overlayTime, swapOverlay } from '../src/core/overlayEdits.js';
import { addFloating, splitItem, trimStart } from '../src/core/projectEdits.js';
import { createEffect, createOverlay, createProject } from '../src/core/projectModel.js';
import { checkProject } from '../src/core/projectCheck.js';
import { searchOptions } from '../src/core/optionSearch.js';
import { nameOf } from '../src/ui/timelineItems.js';
import { near, same, test, report } from './testRunner.js';

const SIDE = 64;
const size = { width: SIDE, height: SIDE };
const gl = openContext(document.createElement('canvas'));
const passes = createPassLibrary(gl);
const target = createTarget(gl, SIDE, SIDE);
const TIMES = [0.12, 0.7, 1.9];

function drawn(overlay, time, amount = 0.5) {
  const pixels = new Uint8Array(SIDE * SIDE * 4);
  drawPass(gl, passes.overlay(overlay.id), target, size, (at) => setOverlay(gl, at, { size, time, colour: overlay.colour, amount }));
  gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  return pixels;
}
const total = (pixels) => pixels.reduce((sum, value) => sum + value, 0);

OVERLAY_LIST.forEach((overlay) => test(`overlay ${overlay.id} draws`, () => {
  const pictures = TIMES.map((time) => drawn(overlay, time));
  if (!pictures.some((pixels) => total(pixels) > 2000)) throw new Error('draws nothing');
  const tooBright = pictures.some((pixels) => pixels.some((value, i) => i % 4 !== 3 && value > pixels[i - (i % 4) + 3] + 1));
  if (tooBright) throw new Error('a colour is stronger than its cover');
  if (overlay.blend !== 'multiply' && overlay.blend !== 'overlay' && total(drawn(overlay, 0.7, 0)) > 0) throw new Error('still shows at no strength');
  same(gl.getError(), 0);
}));
test('overlays have one id and one name each, in a real group', () => {
  same([new Set(OVERLAY_LIST.map(({ id }) => id)).size, new Set(OVERLAY_LIST.map(({ label }) => label)).size], [OVERLAY_LIST.length, OVERLAY_LIST.length]);
  same(OVERLAY_LIST.filter(({ group, blend }) => !OVERLAY_GROUPS.some(({ id }) => id === group) || !BLEND_MODES.some(({ id }) => id === blend)), []);
  same(POPULAR_OVERLAYS.filter((id) => !findOverlay(id)), []);
});
function valuesGivenTo(name, glsl) {
  return [...glsl.matchAll(new RegExp(`\\b${name}\\(`, 'g'))].map(({ index }) => {
    const values = [''];
    let depth = 0;
    for (const letter of glsl.slice(index + name.length + 1)) {
      if (letter === ')' && depth === 0) break;
      depth += letter === '(' ? 1 : letter === ')' ? -1 : 0;
      if (letter === ',' && depth === 0) values.push(''); else values[values.length - 1] += letter;
    }
    return values.map((value) => value.trim());
  });
}
test('no drawing uses sums that phones may work out differently', () => {
  same(valuesGivenTo('pow', 'pow(spot(q, 2.0), 8.0) + pow(a - b, 2.0)'), [['spot(q, 2.0)', '8.0'], ['a - b', '2.0']]);
  const unsafe = ({ glsl }) => valuesGivenTo('pow', glsl).some(([, power]) => Number(power) === 2)
    || valuesGivenTo('smoothstep', glsl).some(([from, to]) => Number(from) >= Number(to));
  same([...OVERLAY_LIST, ...EFFECTS, ...TRANSITIONS].filter(unsafe).map(({ id }) => id), []);
});
test('close spellings are offered only when nothing is spelt that way', () => {
  const ids = (typed) => searchOptions([{ id: 'dreamFlowers', label: 'Dreamy flowers', words: 'bloom' }, { id: 'inkSplash', label: 'Ink splash', words: 'blood' }], typed).map(({ id }) => id);
  same([ids('blood'), ids('blom')[0]], [['inkSplash'], 'dreamFlowers']);
});
test('a search finds overlays by everyday words', () => {
  same(['snow', 'confetti', 'rec', 'manga', 'polaroid'].map((typed) => searchOptions(OVERLAY_LIST, typed).length > 0), Array(5).fill(true));
});
const withOverlay = (id) => addFloating(createProject('x', '9:16'), 'layers', createOverlay(findOverlay(id), 0));
test('cutting an overlay in two keeps its movement going', () => {
  const project = withOverlay('softSnow');
  project.layers[0].overlay.speed = 2;
  const { project: cut } = splitItem(project, project.layers[0].id, 1);
  same(cut.layers.map(({ overlay }) => overlay.offset), [0, 2]);
  near(overlayTime(cut.layers[1].overlay, 0.5), overlayTime(project.layers[0].overlay, 1.5));
});
test('trimming the start of an overlay keeps its movement in place', () => {
  const project = withOverlay('softSnow');
  const [before] = project.layers;
  const [after] = trimStart(project, before.id, 1).layers;
  same([after.start, after.overlay.offset], [1, 1]);
});
test('changing the overlay keeps its place, speed and strength', () => {
  const [item] = withOverlay('softSnow').layers;
  const changed = swapOverlay({ ...item, pose: { ...item.pose, scale: [0.4] }, overlay: { ...item.overlay, amount: 0.9, speed: 1.5 } }, findOverlay('warmLeak'));
  same([changed.overlay.id, changed.overlay.amount, changed.overlay.speed, changed.pose.scale, changed.blend, nameOf(changed)], ['warmLeak', 0.9, 1.5, [0.4], 'screen', 'Warm leak']);
});
test('edits made before overlays still open', () => {
  const old = { ...createProject('x', '9:16'), version: 4 };
  same(checkProject(old).project.version, createProject('x', '9:16').version);
});
test('hearts on overlays come back from a backup', () => {
  same(mergeFavourites({ overlays: ['fog'] }, { overlays: ['fire', 'fog'] }, new Map()), { overlays: ['fog', 'fire'] });
});
test('an overlay shows in the picture, moves, fades and takes effects', () => {
  const canvas = document.createElement('canvas');
  const scene = createSceneRenderer(canvas, { preserveDrawingBuffer: true });
  scene.resize(SIDE, SIDE);
  const context = canvas.getContext('webgl2');
  const look = (change) => {
    const project = withOverlay('softFrame');
    project.layers[0] = { ...project.layers[0], ...change(project.layers[0]) };
    scene.render(project, 0.5, () => null);
    const pixels = new Uint8Array(SIDE * SIDE * 4);
    context.readPixels(0, 0, SIDE, SIDE, context.RGBA, context.UNSIGNED_BYTE, pixels);
    return [pixels[(SIDE * 32 + 1) * 4] > 60, pixels[(SIDE * 32 + 17) * 4] > 60];
  };
  same(look(() => ({})), [true, false]);
  same(look(({ pose }) => ({ pose: { ...pose, scale: [0.5] } })), [false, true]);
  same(look(({ pose }) => ({ pose: { ...pose, opacity: [0] } })), [false, false]);
  same(look(() => ({ effects: [createEffect('silhouette', 1, '#0000ff')] })), [false, false]);
  same(scene.boxOf(withOverlay('fog').layers[0]), size);
  scene.destroy();
});

report();
