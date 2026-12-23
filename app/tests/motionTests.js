import { DANCE_MOVES } from '../src/config/danceMoves.js';
import { beatBefore, drawnPose, momentOf, repeatedMoment, startsOver, surroundings } from '../src/core/itemMotion.js';
import { applyMotionPreset, canRepeat, clearKeys, copyKeys, hasKeyAt, keySpan, pasteKeys, setValue, toggleKey, toggleKeysAt, valueAt, withRepeat } from '../src/core/keyframes.js';
import { MOTION_PRESETS } from '../src/config/motionPresets.js';
import * as model from '../src/core/projectModel.js';
import { curveAt, withCurveAt } from '../src/core/curveCopying.js';
import { splitItem } from '../src/core/projectEdits.js';
import { pasteAt } from '../src/core/keyframePasting.js';
import { playedOut } from '../src/core/playedOut.js';
import { applyRecording, carriedPose } from '../src/core/recordedMove.js';
import { near, same, test, report } from './testRunner.js';

const LINE = { kind: 'bezier', p: [0, 0, 1, 1] };
const key = (t, v) => ({ t, v, ease: LINE });
const text = (more = {}) => ({ ...model.createText('a', 0), duration: 6, ...more });
const when = (beats, startsAt = 0) => ({ beats, startsAt });
const beats = [1, 1.5, 2, 2.5, 3];

test('a copied curve changes how the next star is reached, and nothing else', () => {
  const [bent, hold] = [{ kind: 'bezier', p: [0.9, 0, 0.1, 1] }, { kind: 'hold' }];
  const from = text({ keys: { position: [{ ...key(0, [0, 0]), ease: bent }, key(2, [1, 0])], scale: [key(1, [1])] } });
  same([curveAt(from, 0, 'position'), curveAt(from, 2, 'scale'), curveAt(from, 1, 'scale')], [bent, bent, null]);
  const onto = text({ keys: { position: [key(0, [0, 0]), key(1, [1, 0]), key(3, [0, 0])], scale: [key(1, [1]), key(3, [2])], opacity: [key(3, [0])] } });
  const pasted = withCurveAt(onto, 1, hold);
  same(pasted.keys.position.map(({ ease }) => ease.kind), ['bezier', 'hold', 'bezier']);
  same(pasted.keys.scale.map(({ ease }) => ease.kind), ['hold', 'bezier']);
  const poses = (item) => Object.values(item.keys).flat().map(({ t, v }) => [t, v]);
  same(poses(pasted), poses(onto));
  same(withCurveAt(onto, 3, hold).keys.opacity, onto.keys.opacity);
});
test('beats are counted from the first, and a steady one stands in for no song', () => {
  same([beatBefore(beats, 0.9, 1), beatBefore(beats, 2.6, 2).turn, beatBefore(beats, 9, 1).gap], [null, 1, Infinity]);
  near(beatBefore(beats, 2.6, 2).since, 0.6);
  near(beatBefore([], 1.2, 1).since, 0.2);
});
test('every dance move starts and ends at rest, whatever the strength', () => DANCE_MOVES.forEach(({ id, tracks }) => {
  const danced = text({ dance: { id, strength: 2, every: 1 } });
  for (const t of [0.5, 1, 1.4999]) {
    const pose = drawnPose(danced, t, when([1, 1.5]));
    near(pose.position[1], 0, 2e-3); near(pose.position[0], 0, 2e-3); near(pose.scale[0], 1, 2e-3); near(pose.opacity[0], 1, 2e-2);
    near(Math.abs(pose.rotation[0] % 360) % 359.9, 0, 0.2);
  }
  if (!Object.keys(tracks).length) throw new Error('no movement');
}));
test('dancing follows the beats when the song or the layer slides', () => {
  const danced = text({ dance: { id: 'pulse', strength: 1, every: 1 } });
  near(drawnPose(danced, 1.07, when(beats)).scale[0], 1.16);
  near(drawnPose(danced, 0.57, when(beats, 0.5)).scale[0], 1.16);
  near(drawnPose(danced, 1.27, when(beats.map((beat) => beat + 0.2))).scale[0], 1.16);
});
test('alternating moves go the other way every second beat', () => {
  const danced = text({ dance: { id: 'rock', strength: 1, every: 1 } });
  same([1.12, 1.62].map((t) => Math.round(drawnPose(danced, t, when(beats)).rotation[0])), [8, -8]);
});
test('moves loop, swing and start again on beats', () => {
  const moved = (repeat) => text({ repeat, keys: { scale: [key(1, [1]), key(2, [2])] } });
  const at = (repeat, t) => Math.round(drawnPose(moved(repeat), t, when(beats)).scale[0] * 100) / 100;
  same([at(null, 3.25), at('loop', 0.5), at('loop', 3.25), at('swing', 2.25), at('swing', 3.25)], [2, 1, 1.25, 1.75, 1.25]);
  same([at('beat1', 0.5), at('beat1', 1.75), at('beat2', 2.75), at('beat1', 5)], [2, 1.25, 1.75, 2]);
  same([startsOver(moved('loop'), 2.99, 3.01, when(beats)), startsOver(moved('swing'), 2.99, 3.01, when(beats)), clearKeys(moved('loop')).repeat], [true, false, null]);
});
test('splitting a looping layer does not change what it shows', () => {
  const layer = text({ repeat: 'loop', keys: { scale: [key(0, [1]), key(0.7, [2])] } });
  const { project } = splitItem({ ...model.createProject('x', '9:16'), layers: [layer] }, layer.id, 2.3);
  const [, right] = project.layers;
  [0, 0.4, 1.9].forEach((t) => near(drawnPose(right, t, when([])).scale[0], drawnPose(layer, t + 2.3, when([])).scale[0]));
});
test('a recording becomes few keyframes that follow the finger', () => {
  const samples = Array.from({ length: 121 }, (_, i) => ({ t: 1 + i / 60, position: [Math.sin(i / 20) * 0.3, i / 400], scale: [1], rotation: [0] }));
  const item = applyRecording(text({ keys: { position: [key(0, [9, 9]), key(2, [5, 5]), key(5, [7, 7])] } }), samples, ['position']);
  const count = item.keys.position.length;
  if (count > 30) throw new Error(`${count} keyframes`);
  samples.forEach(({ t, position }) => valueAt(item, 'position', t).forEach((v, i) => near(v, position[i], 0.012)));
  same([item.keys.position[0].t, item.keys.position.at(-1).t, item.keys.scale], [0, 5, undefined]);
});
test('a recording takes the place of a one-tap move', () => {
  const preset = MOTION_PRESETS.find(({ id }) => id === 'slideLeft');
  const samples = [0, 1, 2].map((t) => ({ t, position: [t / 10, 0], scale: [1], rotation: [0] }));
  same(applyRecording(applyMotionPreset(text(), preset), samples, ['position']).move.props, []);
});
test('two fingers size and turn, and full turns keep going', () => {
  const frame = { width: 100, height: 200 };
  const pose = { position: [0, 0], scale: [1], rotation: [0] };
  const turned = carriedPose(pose, [{ x: 0.4, y: 0.5 }, { x: 0.6, y: 0.5 }], [{ x: 0.5, y: 0.4 }, { x: 0.5, y: 0.6 }], frame);
  near(turned.scale[0], 2); near(turned.rotation[0], 90); near(turned.position[0], 0);
  const samples = Array.from({ length: 37 }, (_, i) => ({ t: i / 10, rotation: [((i * 20 + 180) % 360) - 180] }));
  near(valueAt(applyRecording(text(), samples, ['rotation']), 'rotation', 3.6), 720);
});
test('an old edit gains repeat and dance without changing', () => same(
  [repeatedMoment(text(), 3, when([])).t, repeatedMoment({ ...text(), repeat: undefined }, 3, when([])).t], [3, 3]));

const swinging = (repeat, more = {}) => text({ repeat, keys: { rotation: [key(0, [-30]), key(1, [30])] }, ...more });
const inEdit = (item) => ({ ...model.createProject('x', '9:16'), layers: [item] });
const REPEATING = ['loop', 'swing', 'beat1', 'beat2', 'beat4'];
const angles = (item) => Array.from({ length: 23 }, (_, i) => Math.round(drawnPose(item, i / 4, when([])).rotation[0]));
const momentIn = (item, t) => (prop) => momentOf(inEdit(item), item, prop, t);

test('changing a repeating move never stops or stretches the repeat', () => REPEATING.forEach((repeat) => {
  const arm = swinging(repeat);
  for (const t of [0, 0.4, 1, 1.7, 3.3, 4.99, 6]) {
    const at = momentIn(arm, t);
    const shown = drawnPose(arm, t, when([])).rotation[0];
    near(valueAt(arm, 'rotation', at('rotation')), shown);
    const changed = setValue(arm, 'rotation', at('rotation'), [77]);
    same(keySpan(changed), keySpan(arm)); near(drawnPose(changed, t, when([])).rotation[0], 77, t === 4.99 ? 1.5 : undefined);
    if (!hasKeyAt(arm, t)) same(keySpan(toggleKeysAt(arm, t, at)), keySpan(arm));
  }
}));
test('a star or paste at the red line on something new leaves the swing alone', () => REPEATING.forEach((repeat) => {
  const arm = swinging(repeat);
  const starred = [2, 4].reduce((it, t) => setValue(toggleKey(it, 'position', t, momentIn(it, t)('position')), 'position', momentIn(it, t)('position'), [t, 0]), arm);
  same([angles(starred), starred.keys.position.map(({ t }) => t)], [angles(arm), [2, 4]]);
  near(drawnPose(starred, 2, when([])).position[0], 2); near(drawnPose(starred, 5, when([])).position[0], 4);
  const pasted = pasteKeys(arm, copyKeys({ keys: { scale: [key(0, [1]), key(2, [2])] } }), momentIn(arm, 3));
  same([angles(pasted), pasted.keys.scale.map(({ t }) => t)], [angles(arm), [3, 5]]);
  const all = toggleKeysAt(arm, 3.3, momentIn(arm, 3.3));
  same([hasKeyAt(all, 3.3), keySpan(all), hasKeyAt(toggleKeysAt(all, 3.3, momentIn(all, 3.3)), 3.3)], [true, keySpan(arm), false]);
}));
const times = (item, prop = 'rotation') => (item.keys[prop] ?? []).map(({ t }) => t);
test('the star button only ever removes the star under the red line', () => REPEATING.forEach((repeat) => {
  const stars = [0, 0.35, 0.7, 1];
  const arm = text({ repeat, keys: { rotation: stars.map((t, i) => key(t, [i * 20])) } });
  const taps = (t) => [toggleKey(arm, 'rotation', t, momentIn(arm, t)('rotation')), toggleKeysAt(arm, t, momentIn(arm, t))];
  for (const t of stars) taps(t).forEach((next) => same(times(next), stars.filter((other) => other !== t)));
  for (let t = 1.05; t < 6; t += 0.05) taps(t).forEach((next) => {
    same([stars.every((star) => times(next).includes(star)), keySpan(next)], [true, keySpan(arm)]);
  });
}));
test('a star at rest between beats, or before the first beat, is left alone', () => {
  const quick = text({ repeat: 'beat1', keys: { rotation: [0, 0.15, 0.35].map((t, i) => key(t, [i * 20])) } });
  same(toggleKey(quick, 'rotation', 4.9, momentIn(quick, 4.9)('rotation')) === quick, true);
  const early = repeatedMoment(quick, 0.6, { beats: [2, 3], startsAt: 0 }).t;
  same(toggleKey(quick, 'rotation', 0.6, early) === quick, true);
});
test('each time round ends on the last star, and starts over right after', () => {
  const at = (t) => drawnPose(swinging('loop'), t, when([])).rotation[0];
  same([at(1), at(2), at(3)], [30, 30, 30]); near(at(1.02), -28.8, 0.01);
});
test('what plays straight through never starts repeating by itself', () => {
  const both = toggleKey(setValue(toggleKey(swinging('swing'), 'position', 0), 'position', 0, [1, 0]), 'position', 3);
  const path = setValue(both, 'position', 3, [4, 0]);
  const left = toggleKey(path, 'rotation', 1);
  for (const t of [0, 3, 5]) near(drawnPose(left, t, when([])).position[0], t ? 4 : 1);
  same([keySpan(left), canRepeat(left), keySpan(withRepeat(left, 'loop')).to, withRepeat(path, 'loop').straight], [null, true, 3, ['position']]);
});
test('recording one move keeps the time of the one that still repeats', () => {
  const arm = swinging('loop'); const pair = { ...arm, keys: { ...arm.keys, position: [key(0, [0, 0]), key(2, [1, 0])] } };
  const samples = [2.5, 3.5, 4.5].map((t) => ({ t, position: [t, 0], scale: [1], rotation: [0] }));
  same(angles(applyRecording(pair, samples, ['position'])), angles(pair));
});
test('a recording or a one-tap move lies over a swing without stopping it', () => {
  const arm = swinging('swing');
  const samples = [0, 1, 2, 3, 4].map((t) => ({ t, position: [t / 10, 0], scale: [1], rotation: [0] }));
  const recorded = applyRecording(arm, samples, ['position']);
  same(angles(recorded), angles(arm)); near(drawnPose(recorded, 3, when([])).position[0], 0.3);
  const fade = MOTION_PRESETS.find(({ tracks }) => Object.keys(tracks).join() === 'opacity') ?? MOTION_PRESETS.find(({ id }) => id === 'slideLeft');
  same(angles(applyMotionPreset(arm, fade)), angles(arm));
  same(applyRecording(arm, samples, ['rotation']).repeat, null);
});
test('what a repeating move showed before a recording stays', () => REPEATING.forEach((repeat) => {
  const arm = swinging(repeat, { duration: 8 });
  const project = inEdit(arm);
  for (const from of [0, 0.4, 1, 1.01, 2.5, 3.37]) {
    const samples = Array.from({ length: 61 }, (_, i) => ({ t: from + i / 60, position: [0, 0], scale: [1], rotation: [drawnPose(arm, from, when([])).rotation[0] + i] }));
    const recorded = applyRecording(arm, samples, ['rotation'], playedOut(project, arm, from));
    for (let t = 0.0131; t < from - 0.001; t += 0.037) {
      const [now, then] = [recorded, arm].map((item) => drawnPose(item, t, when([])).rotation[0]);
      if (Math.abs(now - then) > 1.5) throw new Error(`${repeat} from ${from}: ${now} instead of ${then} at ${t}`);
    }
    same([recorded.repeat, times(recorded).every((t, i, all) => !i || t > all[i - 1])], [null, true]);
  }
}));
test('pasting onto a repeating move keeps its length when it fits', () => {
  const arm = swinging('loop');
  const copied = copyKeys({ keys: { rotation: [key(0, [5]), key(0.7, [9])] } });
  const pasted = pasteAt(inEdit(arm), arm, copied, 3.6);
  same([keySpan(pasted.item), pasted.moved, pasted.longer], [keySpan(arm), true, false]);
  const long = pasteAt(inEdit(arm), arm, copyKeys({ keys: { rotation: [key(0, [5]), key(1.7, [9])] } }), 3.6);
  same([times(long.item), long.longer], [[0, 1, 1.7], true]);
  const plain = text();
  same(pasteAt(inEdit(plain), plain, copied, 2), { item: pasteKeys(plain, copied, () => 2), moved: false, longer: false });
});
test('one star away from the repeat comes and goes without a trace', () => {
  const arm = swinging('loop');
  const starred = toggleKeysAt(arm, 3.4, momentIn(arm, 3.4));
  same([times(starred), times(starred, 'position')], [[0, 1], [3.4]]);
  const back = toggleKeysAt(starred, 3.4, momentIn(starred, 3.4));
  same([times(back), times(back, 'position'), times(back, 'scale')], [[0, 1], [], []]);
});
test('a follower does not smear when its leader starts over', () => {
  const leader = swinging('loop');
  const follower = { ...text(), link: { id: leader.id, from: { position: [0, 0], scale: [1], rotation: [0] } } };
  const project = { ...inEdit(leader), layers: [leader, follower] };
  const around = { ...surroundings(project), startsAt: 0 };
  same([[1.99, 2.02], [2.4, 2.43]].map(([a, b]) => startsOver(follower, a, b, around)), [true, false]);
});
test('a recording late in a long repeating layer finishes quickly', () => {
  const steady = (t, v) => ({ ...key(t, v), ease: { kind: 'bezier', p: [0, 0, 1, 1] } });
  const arm = { ...swinging('loop', { duration: 180 }), keys: { rotation: [steady(0, [-30]), steady(0.2, [30])] } };
  const before = playedOut(inEdit(arm), arm, 175);
  const samples = Array.from({ length: 60 }, (_, i) => ({ t: 175 + i / 30, position: [0, 0], scale: [1], rotation: [i] }));
  const since = performance.now();
  const recorded = applyRecording(arm, samples, ['rotation'], before);
  same(performance.now() - since < 700, true);
  before.forEach(({ t, rotation }) => near(valueAt(recorded, 'rotation', t), rotation[0], 0.95));
});
test('swapping a repeating one-tap move keeps it repeating', () => {
  const slide = (id, more) => ({ ...applyMotionPreset(more, MOTION_PRESETS.find((preset) => preset.id === id)), repeat: 'loop' });
  same(applyMotionPreset(slide('slideLeft', swinging(null)), MOTION_PRESETS.find(({ id }) => id === 'riseUp')).straight, undefined);
});
report();
