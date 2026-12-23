import { projectDatabase } from '../src/storage/projectDatabase.js';
import { holdEdit } from '../src/storage/editLock.js';
import { backUp, restore } from '../src/storage/editBackup.js';
import * as beatEdits from '../src/core/beatEdits.js';
import { importMedia } from '../src/media/mediaImport.js';
import { test, near, same, report } from './testRunner.js';
import { easeValue } from '../src/core/easing.js';
import * as keys from '../src/core/keyframes.js';
import * as model from '../src/core/projectModel.js';
import * as edits from '../src/core/projectEdits.js';
import * as time from '../src/core/timelineMath.js';
import { rampProgress } from '../src/core/speedRamp.js';
import { detectBeats } from '../src/core/beatDetection.js';
import { containsPoint, inverseMatrix } from '../src/core/layerTransform.js';
import { wrapText } from '../src/core/textLayout.js';
import { gainAt, soundPlan, soundWindows } from '../src/core/soundPlan.js';
import { createBlobCollector } from '../src/media/blobCollector.js';
import { flipItem, movePivot } from '../src/core/pivot.js';
import * as ramps from '../src/core/rampPoints.js';
import { isNewTap, timeLyrics } from '../src/core/lyricTiming.js';
import { addTimedLines, keepDraft } from '../src/core/lyricLayers.js';
import { placeFilters } from '../src/core/filterPlacing.js';
import { detachSound, shareEffects, shareTextPlace, wearLook } from '../src/core/sharedLooks.js';
import { lettersOf } from '../src/core/letterMotion.js';
import { withoutUnusedMedia } from '../src/core/projectMedia.js';
import { upgradeProject, PROJECT_VERSION } from '../src/core/projectUpgrade.js';
import { SPEED_RAMPS } from '../src/config/speedRamps.js';
import { MOTION_PRESETS } from '../src/config/motionPresets.js';
import { EASINGS } from '../src/config/easings.js';

const video = { id: 'v', kind: 'video', hasAudio: true, duration: 10, width: 1920, height: 1080 };
const song = { id: 's', kind: 'audio', hasAudio: true, duration: 8, beats: [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4] };
const hero = SPEED_RAMPS.find((r) => r.id === 'hero').points;
const sample = (...lengths) => lengths.reduce((p, duration) =>
  edits.insertClip(p, { ...model.createClip(video), duration }), edits.addMedia(edits.addMedia(model.createProject('x', '9:16'), video), song));

test('easings start at 0 and end at 1', () => EASINGS.forEach(({ ease }) => { near(easeValue(ease, 0), 0); near(easeValue(ease, 1), 1); }));
test('steady easing is linear', () => near(easeValue({ kind: 'bezier', p: [0, 0, 1, 1] }, 0.3), 0.3));
test('changing an animated value adds a keyframe', () => {
  let item = keys.toggleKey(model.createClip(video), 'scale', 0);
  item = keys.setValue(item, 'scale', 2, [3]);
  same(item.keys.scale.length, 2); near(keys.valueAt(item, 'scale', 2)[0], 3);
});
test('removing the last keyframe keeps the look', () => {
  let item = keys.toggleKey(model.createClip(video), 'scale', 1);
  item = keys.setValue(item, 'scale', 1, [2]);
  item = keys.toggleKey(item, 'scale', 1);
  same(item.pose.scale, [2]); same(keys.isAnimated(item, 'scale'), false);
});
test('every motion preset fits short clips', () => MOTION_PRESETS.forEach((preset) => {
  const item = keys.applyMotionPreset({ ...model.createClip(video), duration: 0.3 }, preset);
  Object.values(item.keys).forEach((list) => list.forEach((k, i) => {
    if (k.t < 0 || k.t > 0.3 || (i && k.t <= list[i - 1].t)) throw new Error(preset.id);
  }));
}));
test('split keeps animation, footage and velocity identical', () => {
  let p = sample(4);
  const id = p.clips[0].id;
  p = edits.updateItem(p, id, (c) => keys.applyMotionPreset({ ...c, ramp: hero, trimStart: 1 }, MOTION_PRESETS[0]));
  const before = p.clips[0];
  const { project: after, rightId } = edits.splitItem(p, id, 1.7);
  const right = after.clips.find((c) => c.id === rightId);
  for (const t of [0.2, 1, 1.6]) near(time.sourceTimeAt(after.clips[0], t), time.sourceTimeAt(before, t));
  for (const t of [1.8, 2.5, 3.9]) {
    near(time.sourceTimeAt(right, t - 1.7), time.sourceTimeAt(before, t));
    near(keys.valueAt(right, 'scale', t - 1.7)[0], keys.valueAt(before, 'scale', t)[0]);
  }
  near(time.projectDuration(after), 4);
});
test('ramps use exactly all the footage', () => SPEED_RAMPS.forEach((r) => near(rampProgress(r.points, 1), 1)));
test('trimming cannot run past the footage', () => {
  let p = sample(4); const id = p.clips[0].id;
  p = edits.trimEnd(p, id, 99); near(p.clips[0].duration, 10);
  p = edits.trimStart(p, id, 3); near(p.clips[0].trimStart, 3); near(p.clips[0].duration, 7);
  p = edits.trimStart(p, id, -9); near(p.clips[0].trimStart, 0); near(p.clips[0].duration, 10);
});
test('speed changes length', () => { const p = sample(4); near(edits.setSpeed(p, p.clips[0].id, 2).clips[0].duration, 2); });
test('transitions do not change length and blend across the cut', () => {
  let p = sample(2, 2);
  p = edits.setTransition(p, p.clips[0].id, { type: 'fade', duration: 0.5 });
  near(time.projectDuration(p), 4);
  near(time.sceneAt(p, 2).progress, 0.5); same(time.sceneAt(p, 1.7).to, null); same(time.sceneAt(p, 2.3).to, null);
  same(time.sceneAt(p, 2.3).from.item.id, p.clips[1].id); near(time.sceneAt(p, 2.2).to.localT, 0.2);
});
test('cuts snap to beats', () => {
  let p = sample(1.1, 1.3, 0.8);
  p = edits.addFloating(p, 'songs', model.createSong(song, 0));
  same(time.layoutClips(edits.snapCutsToBeats(p)).map((e) => Math.round(e.end * 100) / 100), [1, 2.5, 3]);
});
test('beat finder locks on to 120 bpm', () => {
  const rate = 8000; const samples = new Float32Array(rate * 10);
  for (let b = 0.25; b < 10; b += 0.5) for (let i = 0; i < 600; i += 1) samples[Math.round(b * rate) + i] = Math.sin(i * 0.06) * Math.exp(-i / 150);
  const beats = detectBeats(samples, rate);
  near(beats.length, 20, 1); beats.forEach((b) => near((b - 0.25 + 0.25) % 0.5, 0.25, 0.04));
});
test('silence has no beats', () => same(detectBeats(new Float32Array(80000), 8000), []));
test('item centre maps to picture centre', () => {
  const pose = { position: [0.2, -0.1], scale: [0.5], rotation: [37], opacity: [1] };
  const frame = { width: 1080, height: 1920 };
  const m = inverseMatrix(pose, { width: 400, height: 300 }, frame);
  const [x, y] = [0.7 * 1080, 0.4 * 1920];
  near(m[0] * x + m[3] * y + m[6], 0.5); near(m[1] * x + m[4] * y + m[7], 0.5);
  same(containsPoint(pose, { width: 400, height: 300 }, frame, 0.7, 0.4), true);
  same(containsPoint(pose, { width: 400, height: 300 }, frame, 0.1, 0.9), false);
});
test('trimming a velocity clip keeps the footage already showing', () => {
  const p = edits.updateItem(sample(5), sample(5).clips[0].id, (c) => c);
  const id = p.clips[0].id;
  const ramped = edits.updateItem(p, id, (c) => ({ ...c, ramp: hero, trimStart: 2 }));
  const before = ramped.clips[0];
  const cutFront = edits.trimStart(ramped, id, 1).clips[0];
  for (const t of [1, 2, 3.5, 4.9]) near(time.sourceTimeAt(cutFront, t - 1), time.sourceTimeAt(before, t));
  const cutEnd = edits.trimEnd(ramped, id, 3).clips[0];
  for (const t of [0, 1, 2.9]) near(time.sourceTimeAt(cutEnd, t), time.sourceTimeAt(before, t));
  const longer = edits.trimEnd(ramped, id, 99).clips[0];
  near(longer.trimStart + longer.speed * longer.duration, 10); near(time.sourceTimeAt(longer, 2), time.sourceTimeAt(before, 2));
});
test('transitions never show trimmed footage', () => {
  const clip = { ...model.createClip(video), trimStart: 3, duration: 2 };
  near(time.sourceTimeAt(clip, -0.4), 3); if (time.sourceTimeAt(clip, 2.4) > 5) throw new Error('past the trim');
});
test('beat snapping leaves far cuts alone', () => {
  const far = edits.addFloating(sample(2, 2), 'songs', model.createSong(song, 20));
  same(edits.snapCutsToBeats(far), far);
  const long = edits.addFloating(sample(3.1, 3.2, 6, 3), 'songs', model.createSong(song, 0));
  const ends = time.layoutClips(edits.snapCutsToBeats(long)).map((e) => Math.round(e.clip.duration * 100) / 100);
  same(ends.slice(2), [6, 3]);
});
test('speed never makes a clip too short to hold', () => {
  const p = sample(0.06); if (edits.setSpeed(p, p.clips[0].id, 4).clips[0].duration < 1 / 30 - 1e-6) throw new Error('too short');
});
test('joined emoji stay whole', () => same(lettersOf('a👍🏽👨‍👩‍👧').length, 3));
test('old edits upgrade without losing anything', () => {
  const { version, ...old } = sample(2); const clip = { ...old.clips[0], volume: 0.4 };
  ['muted', 'fadeIn', 'fadeOut', 'pivot', 'flipped'].forEach((name) => delete clip[name]);
  const { project } = upgradeProject({ ...old, clips: [clip] });
  same([project.version, project.clips[0].volume, project.clips[0].pivot, project.clips[0].muted], [PROJECT_VERSION, 0.4, [0.5, 0.5], false]);
  same(upgradeProject({ ...old, version: 99 }).tooNew, true);
});
test('unused media is dropped, used media kept', () => {
  const { project, unusedIds } = withoutUnusedMedia(sample(2)); same(unusedIds, ['s']); same(Object.keys(project.media), ['v']);
});
test('repeating or clearing a move never drifts', () => {
  const clip = { ...model.createClip(video), pose: { position: [0.2, 0], scale: [0.6], rotation: [10], opacity: [1] } };
  for (const preset of MOTION_PRESETS) {
    const once = keys.applyMotionPreset(clip, preset);
    same(keys.applyMotionPreset(once, preset), once);
    same(keys.clearKeys(once), clip);
  }
});
test('long lyrics wrap between words and keep every letter', () => {
  const text = 'I keep thinking about you every single night\nand abcdefghijklmnop';
  const lines = wrapText(text, (words) => words.length, 12);
  if (lines.some((line) => line.length > 12)) throw new Error('too wide');
  same(lines.join('').replace(/ /g, ''), text.replace(/[ \n]/g, ''));
});
test('songs fade out at the end of the video', () => {
  const p = edits.addFloating(sample(5), 'songs', { ...model.createSong(song, 0), fadeOut: 2 });
  const planned = soundPlan(p).find((entry) => entry.item.kind === 'song');
  near(planned.length, 5); near(gainAt(planned, 2.9), 1); near(gainAt(planned, 4), 0.5); near(gainAt(planned, 5), 0);
});
test('only the used part of a sound is asked for', () => {
  const p = edits.trimStart(sample(6), sample(6).clips[0].id, 0);
  const cut = edits.updateItem(p, p.clips[0].id, (c) => ({ ...c, trimStart: 2, duration: 3 }));
  same(soundWindows(cut).get('v'), [{ from: 2, to: 5 }]);
});
test('new layers never add a black tail', () => {
  for (const start of [0, 3, 4.5, 5]) {
    const item = edits.placeWithin(model.createText('a', start), 5);
    if (item.start < 0 || item.duration < 1 || item.start + item.duration > 5.001) throw new Error(`started at ${start}`);
  }
  same(edits.placeWithin(model.createText('a', 5), 0).start, 5);
});
test('a file written in pieces, then corrected, comes out whole', async () => {
  const collector = createBlobCollector('x');
  const put = (position, ...bytes) => collector.write({ position, data: new Uint8Array(bytes) });
  put(0, 1, 2, 3, 4); put(4, 5, 6); put(6, 7, 8); put(3, 9, 9, 9, 9); put(0, 0);
  same([...new Uint8Array(await collector.result().arrayBuffer())], [0, 2, 3, 9, 9, 9, 9, 8]);
});
const frame = { width: 540, height: 960 };
const box = { width: 400, height: 300 };
test('moving the turning point never moves the picture', () => {
  let item = { ...model.createLayer(video, 0), pose: { position: [0.1, -0.2], scale: [0.6], rotation: [25], opacity: [1] } };
  item = keys.setValue(keys.toggleKey(item, 'position', 0), 'position', 2, [0.3, 0.1]);
  const before = inverseMatrix(keys.poseAt(item, 1), box, frame, item);
  const moved = movePivot(item, 1, [0.2, 0.9], box, frame);
  const after = inverseMatrix(keys.poseAt(moved, 1), box, frame, moved);
  before.forEach((n, i) => near(after[i], n)); same(moved.pivot, [0.2, 0.9]);
});
test('turning swings about the joint', () => {
  const item = movePivot(model.createLayer(video, 0), 0, [0.5, 1], box, frame);
  const at = (rotation) => inverseMatrix({ ...item.pose, rotation: [rotation] }, box, frame, item);
  const [px, py] = [frame.width * (0.5 + item.pose.position[0]), frame.height * (0.5 + item.pose.position[1])];
  for (const m of [at(0), at(70)]) { near(m[0] * px + m[3] * py + m[6], 0.5); near(m[1] * px + m[4] * py + m[7], 1); }
});
test('flipping twice changes nothing', () => {
  const item = movePivot(model.createLayer(video, 0), 0, [0.2, 0.3], box, frame);
  const twice = flipItem(flipItem(item, 0, box, frame), 0, box, frame);
  near(twice.pose.position[0], item.pose.position[0]); near(twice.pivot[0], 0.2); same(twice.flipped, false);
});
test('velocity points stay in order', () => {
  const { points, index } = ramps.addPoint(ramps.STEADY, 0.5, 9);
  same([index, points[1]], [1, [0.5, 5]]);
  near(ramps.movePoint(points, 1, 2, 1)[1][0], 0.98); same(ramps.movePoint(points, 0, 0.4, 2)[0], [0, 2]);
  same(ramps.removePoint(points, 1), ramps.STEADY); same(ramps.addPoint(points, 0.51, 1), null);
});
test('an accidental double tap keeps every lyric line', () => {
  const taps = [1, 1.1, 3].reduce((marks, t) => (isNewTap(marks, t) ? [...marks, { t, words: true }] : marks), []);
  same(timeLyrics(['one', 'two'], taps, 10).map((line) => line.text), ['one', 'two']);
});
test('overlapping fades still meet at a peak', () => {
  const p = sample(2); const faded = edits.updateItem(p, p.clips[0].id, (c) => ({ ...c, fadeIn: 3, fadeOut: 1 }));
  const [plan] = soundPlan(faded);
  near(plan.fadeIn, 1.5); near(plan.fadeOut, 0.5); near(gainAt(plan, 1.5), plan.item.volume);
});
test('deleting an edit takes its files with it', async () => {
  const p = { ...sample(1), id: `test-${crypto.randomUUID()}`, media: { [`m-${Date.now()}`]: {} } }; const [mediaId] = Object.keys(p.media);
  await projectDatabase.saveMedia({ id: mediaId }); await projectDatabase.saveProject(p);
  await projectDatabase.deleteProject(p);
  same([await projectDatabase.loadProject(p.id), await projectDatabase.loadMedia(mediaId)].filter(Boolean), []);
});
test('lyrics follow the taps', () => same(
  timeLyrics(['a', 'b', 'c'], [{ t: 1, words: true }, { t: 2, words: true }, { t: 4, words: false }], 10),
  [{ text: 'a', start: 1, duration: 1 }, { text: 'b', start: 2, duration: 2 }],
));
test('a look spreads to every clip but hits stay put', () => {
  const p = sample(2, 2); const [a, b] = p.clips;
  let next = edits.updateItem(p, a.id, (c) => ({ ...c, effects: [model.createEffect('shake', 1), model.createEffect('warmth', 0.8)] }));
  next = edits.updateItem(next, b.id, (c) => ({ ...c, effects: [model.createEffect('flash', 1), model.createEffect('mono', 1)] }));
  same(shareEffects(next, a.id, new Set(['warmth', 'mono'])).clips[1].effects.map((e) => e.type), ['flash', 'warmth']);
});
test('a filter goes after a cutout and before the rest, and a swap keeps its place', () => {
  const kinds = { filters: new Set(['mono', 'golden']), cutouts: new Set(['cutGreen']) };
  const placed = (types, chosen) => placeFilters(types.map((type) => ({ type })), chosen.map((type) => ({ type })), kinds).map(({ type }) => type).join();
  same([placed(['cutGreen', 'shake'], ['mono']), placed(['shake', 'cutGreen', 'glow'], ['mono']), placed([], ['mono'])], ['cutGreen,mono,shake', 'shake,cutGreen,mono,glow', 'mono']);
  same([placed(['shake', 'golden', 'glow'], ['mono']), placed(['golden', 'cutGreen'], ['mono']), placed(['shake', 'mono', 'golden'], [])], ['shake,mono,glow', 'cutGreen,mono', 'shake']);
});
test('wearing a look never takes away a cutout', () => {
  const kinds = { replaced: () => true, cutouts: new Set(['cutGreen', 'cutWhite']) };
  const worn = (types, look) => wearLook(types.map((type) => ({ type })), look.map((type) => ({ type })), kinds).map(({ type }) => type).join();
  same([worn(['cutGreen', 'shake'], ['glow']), worn(['shake'], ['cutWhite', 'glow']), worn(['cutGreen'], ['cutWhite', 'glow'])], ['cutGreen,glow', 'cutWhite,glow', 'cutGreen,glow']);
});
test('sound on its own bar plays in the same place', () => {
  const p = sample(2, 3); const { project } = detachSound(p, p.clips[1].id);
  same([project.songs[0].start, project.songs[0].duration, project.clips[1].muted], [2, 3, true]);
  same(soundPlan(project).map((entry) => entry.start), [0, 2]);
});

test('joined scripts stay whole, emoji stay whole', () => {
  same(lettersOf('\u0633\u0644\u0627\u0645').length, 1);
  same(lettersOf('a\u{1F468}\u200D\u{1F469}\u200D\u{1F467}b').length, 3);
});
test('a dropped database connection is opened again', async () => {
  const { transaction } = IDBDatabase.prototype;
  let failures = 1;
  IDBDatabase.prototype.transaction = function flaky(...args) {
    if (failures) { failures -= 1; throw new DOMException('gone', 'InvalidStateError'); }
    return transaction.apply(this, args);
  };
  try { same(Array.isArray(await projectDatabase.listProjects()), true); } finally { IDBDatabase.prototype.transaction = transaction; }
});
test('files picked in the wrong place say where they belong', async () => {
  const reason = (name, type, options) => importMedia(new File(['x'], name, { type }), options).then(() => '', (error) => error.message);
  same(await reason('song.mp3', 'audio/mpeg'), '"song.mp3" is a sound. Add it with Song.');
  same(await reason('cat.png', 'image/png', { asSound: true }), '"cat.png" is a picture. Add it with Add clips or Overlay.');
});
test('an edit is held by one window at a time', async () => {
  const id = `test-${Date.now()}`;
  const first = await holdEdit(id);
  same(await holdEdit(id), null);
  first();
  await new Promise((resolve) => { setTimeout(resolve, 30); });
  (await holdEdit(id))();
});

test('a clip short of footage takes the last beat it can reach', () => {
  const beats = Array.from({ length: 30 }, (_, i) => 0.3 + i * 0.6);
  const base = edits.addMedia(model.createProject('x', '9:16'), { ...song, duration: 20, beats });
  const p = edits.addFloating([{ ...video, duration: 6 }, { ...video, id: 'w', duration: 5 }, video].reduce(
    (result, media) => edits.insertClip(edits.addMedia(result, { ...media, id: `${media.id}${media.duration}` }), model.createClip({ ...media, id: `${media.id}${media.duration}` })), base),
  'songs', model.createSong({ ...song, duration: 20 }, 0));
  const snapped = edits.snapCutsToBeats(p);
  same(time.layoutClips(snapped).slice(0, 2).map((e) => Math.round(e.end * 100) / 100), [5.7, 10.5]);
  same(edits.snapCutsToBeats(snapped), snapped);
});
test('a steady tone has no beats', () =>
  same(detectBeats(Float32Array.from({ length: 80000 }, (_, i) => 0.5 * Math.sin((i / 8000) * 2 * Math.PI * 440)), 8000), []));
test('with only words, the song sets the length', () => {
  const p = edits.addFloating(edits.addMedia(model.createProject('x', '9:16'), song), 'songs', model.createSong(song, 0));
  const worded = edits.addFloating(p, 'layers', model.createText('hi', 1));
  near(time.projectDuration(worded), 8);
  near(time.projectDuration(edits.addFloating(worded, 'layers', { ...model.createLayer(video, 0), duration: 5 })), 5);
});
test('lyrics can be continued later without overlapping', () => {
  const first = addTimedLines(keepDraft(model.createProject('x', '9:16'), 'a\nb'), [{ text: 'a', start: 1, duration: 3 }], 'b');
  same(first.lyrics.draft, 'b');
  const both = addTimedLines(first, [{ text: 'b', start: 2.5, duration: 1 }], '');
  same(both.layers.map((l) => [l.start, l.duration]), [[1, 1.5], [2.5, 1]]); same(both.lyrics, { draft: '', lastLineId: null });
});
test('a new one-tap move replaces the last one but not her own keyframes', () => {
  const by = (id) => MOTION_PRESETS.find((preset) => preset.id === id);
  let item = ['spinIn', 'popIn', 'riseUp', 'slideLeft'].reduce((it, id) => keys.applyMotionPreset(it, by(id)), model.createClip(video));
  same(Object.keys(item.keys), ['position']); same(item.move.id, 'slideLeft');
  item = keys.applyMotionPreset(keys.setValue(item, 'position', 1, [0.3, 0]), by('popIn'));
  same(Object.keys(item.keys).sort(), ['position', 'scale']);
});
test('all text can share one place', () => {
  const [a, b] = ['a', 'b'].map((text) => model.createText(text, 0));
  const p = { ...model.createProject('x', '9:16'), layers: [{ ...a, pose: { ...a.pose, position: [0.1, 0.3], scale: [2] } }, b] };
  const { pose } = shareTextPlace(p, a.id, 0).layers[1]; same([pose.position, pose.scale], [[0.1, 0.3], [2]]);
});
test('all text can share a keyframed place', () => {
  const [a, b] = ['a', 'b'].map((text) => model.createText(text, 0));
  const placed = keys.setValue(keys.toggleKey(a, 'position', 0), 'position', 0, [0.3, 0.3]);
  const { layers } = shareTextPlace({ ...model.createProject('x', '9:16'), layers: [placed, b] }, a.id, 0);
  same(keys.valueAt(layers[1], 'position', 0), [0.3, 0.3]);
});
test('a clip can be carried to any place', () => {
  const p = sample(1, 2, 3); const [a, b, c] = p.clips.map((clip) => clip.id);
  same(edits.moveClipTo(p, a, 2).clips.map((clip) => clip.id), [b, c, a]);
  same(edits.moveClipTo(p, c, 0).clips.map((clip) => clip.id), [c, a, b]); same(edits.moveClipTo(p, b, 1), p);
});
test('sliding a keyframe keeps the order and stays in the clip', () => {
  let item = { ...model.createClip(video), duration: 4 };
  for (const t of [0, 1, 3]) item = keys.toggleKey(item, 'scale', t);
  item = keys.toggleKey(item, 'opacity', 1);
  const times = (it, prop) => it.keys[prop].map((key) => Math.round(key.t * 100) / 100);
  const slid = keys.moveKeysAt(item, 1, 2);
  same([slid.t, times(slid.item, 'scale'), times(slid.item, 'opacity')], [2, [0, 2, 3], [2]]);
  same(times(keys.moveKeysAt(item, 1, 9).item, 'scale'), [0, 2.97, 3]);
  same(times(keys.moveKeysAt(item, 3, 9).item, 'scale'), [0, 1, 4]);
});
test('put all text in this place never copies a shrunk or off-screen moment', () => {
  const place = (keys) => {
    const base = { ...model.createText('Hi', 0), duration: 3 };
    const project = { ...sample(1), layers: [{ ...base, id: 'one', keys }, { ...base, id: 'two' }] };
    return shareTextPlace(project, 'one', 0).layers[1].pose;
  };
  const key = (t, v) => ({ t, v, ease: [0, 0, 1, 1] });
  near(place({ scale: [key(0.5, [0.01]), key(1, [1])] }).scale[0], 1);
  near(place({ position: [key(0.5, [-1.1, 0.2]), key(1, [0.1, 0.2])] }).position[0], 0.1);
});
test('beats can be added, removed, tapped, halved and doubled', () => {
  const song = { id: 's', mediaId: 'm', start: 1, trimStart: 0, speed: 1, duration: 9, followed: true };
  const base = { ...model.createProject('x', '9:16'), media: { m: { id: 'm', beats: [1, 2, 3, 4] } }, songs: [song] };
  const list = (project) => project.media.m.beats;
  same(list(beatEdits.toggleBeat(base, song, 3.05)), [1, 3, 4]);
  same(list(beatEdits.toggleBeat(base, song, 3.5)), [1, 2, 2.5, 3, 4]);
  same(list(beatEdits.tapBeats(base, song, [2.4, 2.9, 3.4])), [1, 1.4, 1.9, 2.4, 3, 4]);
  same(list(beatEdits.everyOtherBeat(base, song)), [1, 3]);
  same(list(beatEdits.twiceTheBeats(base, song)), [1, 1.5, 2, 2.5, 3, 3.5, 4]);
  same(time.beatTimes({ ...base, songs: [{ ...song, followed: false }] }), []);
});
test('a backup brings back an edit with its files, and never replaces one', async () => {
  const id = `test-${crypto.randomUUID()}`;
  const name = `Kept ${id.slice(5, 13)}`;
  const original = { ...model.createProject(name, '9:16'), id, media: { [id]: { id, name: 'clip' } } };
  await projectDatabase.saveMedia({ id, blob: new Blob(['film'], { type: 'video/mp4' }), audioBlob: new Blob(['sound!'], { type: 'audio/mp4' }), strip: { url: 'data:image/png;base64,AA', count: 2 } });
  await projectDatabase.saveProject(original);
  const { file, missing } = await backUp([id]);
  await projectDatabase.deleteProject(original);
  same([missing, await projectDatabase.loadMedia(id)], [[], undefined]);
  await restore(file);
  const record = await projectDatabase.loadMedia(id);
  same([(await projectDatabase.loadProject(id)).name, await record.blob.text(), await record.audioBlob.text(), record.strip.count], [name, 'film', 'sound!', 2]);
  const { names: [again] } = await restore(file);
  same(again, `${name} copy`);
  const cut = await restore(file.slice(0, file.size - 2)).catch((error) => error.name);
  const other = await restore(new Blob(['hello there, not a backup'])).catch((error) => error.name);
  same([cut, other], ['BackupProblem', 'BackupProblem']);
  for (const project of await projectDatabase.listProjects()) if (project.media?.[id]) await projectDatabase.deleteProject(project);
});
test('keyframes copy and paste onto another moment', () => {
  const key = (t, v) => ({ t, v, ease: [0, 0, 1, 1] });
  const item = { ...model.createText('a', 0), duration: 4, keys: { scale: [key(1, [1]), key(2, [3])], rotation: [key(1, [90])] } };
  same(Object.keys(keys.copyKeys(item, 1)), ['scale', 'rotation']);
  const pasted = keys.pasteKeys({ ...item, keys: { scale: [key(2.5, [9])] } }, keys.copyKeys(item), () => 2.5);
  same([pasted.keys.scale.map((k) => [k.t, k.v[0]]), pasted.keys.rotation[0].t], [[[2.5, 1], [3.5, 3]], 2.5]);
  same(keys.copyKeys({ ...item, keys: {} }), null);
  const starred = keys.toggleKeysAt(model.createText('b', 0), 1);
  same([Object.keys(starred.keys).length, keys.hasKeyAt(starred, 1), keys.hasKeyAt(keys.toggleKeysAt(starred, 1), 1)], [4, true, false]);
});
test('restacking moves a layer only past ones it shares the screen with', () => {
  const layer = (id, start) => ({ ...model.createText(id, start), id, duration: 2 });
  const project = { ...model.createProject('x', '9:16'), layers: [layer('a', 0), layer('far', 8), layer('b', 1), layer('c', 1)] };
  const order = (p) => p.layers.map(({ id }) => id).join('');
  same([order(edits.restack(project, 'a', 1)), order(edits.restack(project, 'c', -2)), edits.restack(project, 'far', 1) === project], ['farbac', 'cafarb', true]);
});
test('a duplicate is separate, well named, and keeps its files when the other goes', async () => {
  const stamp = crypto.randomUUID(); const original = { ...sample(1), id: `test-${stamp}`, name: 'Dance', media: { [`both-${stamp}`]: {} } };
  const copy = model.copyOfProject(original, ['Dance', 'Dance copy']);
  same([copy.name, copy.id === original.id, model.copyOfProject(copy, []).name], ['Dance copy 2', false, 'Dance copy']);
  await projectDatabase.saveMedia({ id: `both-${stamp}` });
  await projectDatabase.saveProject(original); await projectDatabase.saveProject(copy);
  await projectDatabase.deleteProject(original); await projectDatabase.deleteUnlistedMedia([`both-${stamp}`]);
  same(Boolean(await projectDatabase.loadMedia(`both-${stamp}`)), true);
  await projectDatabase.deleteProject(copy);
  same(Boolean(await projectDatabase.loadMedia(`both-${stamp}`)), false);
});
report();
