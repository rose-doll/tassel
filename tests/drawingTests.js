import { createPages, flipbookLength, holdPage, inDrawingOrder, isPlayingOn, movePage, pageIndexAt, pictureIdAt, removePage, setPagePlay, setPageRate, showsAllPages, withPages } from '../src/core/flipbook.js';
import { changeFlipbook } from '../src/core/flipbookEdits.js';
import { projectDuration, sourceTimeAt } from '../src/core/timelineMath.js';
import { cropToRatio, dragCorner, slideCrop, tidyCrop } from '../src/core/cropShape.js';
import { isShowing, setSpanEnd } from '../src/core/effectSpans.js';
import { gripSpot, isForGrip, isMeant, sizeAndTurn } from '../src/core/gripPlace.js';
import { pictureToFrame } from '../src/core/layerTransform.js';
import { ownPoseInProject, poseInProject } from '../src/core/itemMotion.js';
import { followedPose, ownPose, ownStep, possibleLeaders } from '../src/core/layerLinks.js';
import { leavingState, exitSeconds } from '../src/core/letterMotion.js';
import { changeJoint, linkTo, releaseFollowers, unlink } from '../src/core/linkEdits.js';
import { toggleKeysAt } from '../src/core/keyframes.js';
import { eraseArea } from '../src/core/pictureMask.js';
import { freezeAt } from '../src/core/footageEdits.js';
import { flipItem, movePivot } from '../src/core/pivot.js';
import { shareEffects } from '../src/core/sharedLooks.js';
import { createProjectStore } from '../src/state/projectStore.js';
import { duplicateItem, removeItem, setSpeed, splitItem, trimStart, updateItem } from '../src/core/projectEdits.js';
import { isSeeThrough, liftClip, lowerLayer, putBehind } from '../src/core/laneMoves.js';
import { createCard, createClip, createEffect, createLayer, createProject, createText } from '../src/core/projectModel.js';
import { usedMediaIds } from '../src/core/projectMedia.js';
import { upgradeProject } from '../src/core/projectUpgrade.js';
import { carryWordColours, createWordFinder } from '../src/core/wordColours.js';
import { LETTER_EXITS } from '../src/config/textStyles.js';
import { near, same, test, report } from './testRunner.js';

const picture = (id) => ({ id, kind: 'image', width: 100, height: 100, duration: 3, name: id });
const book = (count, extra = {}) => { const pages = { ...createPages(Array.from({ length: count }, (_, i) => `p${i}`)), seconds: 0.1, ...extra }; return { ...createLayer(picture('p0'), 0), pages, duration: flipbookLength(pages) }; };
const withLayers = (...layers) => ({ ...createProject('x', '9:16'), layers, media: Object.fromEntries(['p0', 'p1', 'p2', 'p3'].map((id) => [id, picture(id)])) });
const shows = (item, times) => times.map((t) => pictureIdAt(item, t));

test('drawings loop, swing and hold', () => {
  same([0, 0.1, 0.39, 0.4, 0.75].map((t) => pageIndexAt(book(4).pages, t)), [0, 1, 3, 0, 3]);
  same([0, 0.3, 0.4, 0.5, 0.6].map((t) => pageIndexAt(book(4, { play: 'swing' }).pages, t)), [0, 3, 2, 1, 0]);
  same([-1, 0.2, 9].map((t) => pageIndexAt(book(4, { play: 'once' }).pages, t)), [0, 2, 3]);
});
test('a flipbook ends on a whole round', () => { near(flipbookLength(book(7).pages), 3.5); near(flipbookLength(book(4, { play: 'once' }).pages), 0.4); near(flipbookLength(book(4, { play: 'swing' }).pages), 3); });
test('cutting a flipbook never changes which drawing shows', () => {
  const project = withLayers(book(4));
  const [{ id }] = project.layers;
  const times = [1.33, 1.75, 2.9];
  const right = splitItem(project, id, 1.27).project.layers[1];
  same(shows(right, times.map((t) => t - 1.27)), shows(project.layers[0], times));
  const [trimmed] = trimStart(project, id, 0.55).layers;
  same(shows(trimmed, times.map((t) => t - 0.55)), shows(project.layers[0], times));
});
test('changing the speed changes how long every drawing shows', () => {
  near(setPageRate(book(4), 5).pages.seconds, 0.2);
  near(setPageRate(book(4), 5).duration, 3.2);
  near(setPageRate(book(4, { play: 'once' }), 5).duration, 0.8);
});
test('drawings can be moved, held and taken out', () => {
  same(movePage(book(3), 0, 1).pages.ids, ['p1', 'p0', 'p2']);
  same(movePage(book(3), 0, 1).mediaId, 'p1');
  same(holdPage(book(3), 1).pages.ids, ['p0', 'p1', 'p1', 'p2']);
  same(removePage(book(1), 0).pages.ids, ['p0']);
});
test('numbered drawings are put in order, others stay as picked', () => {
  const names = (list) => inDrawingOrder(list.map((name) => ({ name }))).map(({ name }) => name);
  same(names(['wave 10.png', 'wave 2.png', 'wave 1.png']), ['wave 1.png', 'wave 2.png', 'wave 10.png']);
  same(names(['sun.png', 'moon 2.png', 'arm 1.png']), ['sun.png', 'moon 2.png', 'arm 1.png']);
});
test('every drawing, and what it was cut from, counts as used', () => {
  const project = withLayers(book(3));
  project.media.p2 = { ...project.media.p2, madeFrom: 'p3' };
  same([...usedMediaIds(project)].sort(), ['p0', 'p1', 'p2', 'p3']);
});

const arm = () => ({ ...createLayer(picture('p0'), 0), pose: { position: [0.1, 0], scale: [1], rotation: [0], opacity: [1] } });
const hand = () => ({ ...createLayer(picture('p1'), 0), pose: { position: [0.3, 0], scale: [0.5], rotation: [10], opacity: [1] } });
const poseOf = (project, id, t = 1) => poseInProject(project, project.layers.find((layer) => layer.id === id), t, t);
const setPose = (project, id, patch) => updateItem(project, id, (it) => ({ ...it, pose: { ...it.pose, ...patch } }));
test('a layer follows another without jumping, turning and growing with it', () => {
  const [a, b] = [arm(), hand()];
  const linked = linkTo(withLayers(a, b), b.id, a.id, 1);
  same(poseOf(linked, b.id), poseOf(withLayers(a, b), b.id));
  const turned = poseOf(setPose(linked, a.id, { rotation: [90], scale: [2] }), b.id);
  near(turned.position[0], 0.1); near(turned.position[1], 0.2 * 2 * (9 / 16)); near(turned.rotation[0], 100); near(turned.scale[0], 1);
});
test('letting go, or removing the leader, leaves a layer where it is', () => {
  const [a, b] = [arm(), hand()];
  const moved = setPose(linkTo(withLayers(a, b), b.id, a.id, 1), a.id, { rotation: [40], scale: [1.5], position: [-0.2, 0.1] });
  const before = poseOf(moved, b.id);
  for (const after of [unlink(moved, b.id, 1), removeItem(releaseFollowers(moved, a.id, 1), a.id)]) {
    const now = poseOf(after, b.id);
    near(now.position[0], before.position[0]); near(now.position[1], before.position[1]); near(now.rotation[0], before.rotation[0]); near(now.scale[0], before.scale[0]);
  }
});
test('letting go keeps an animated layer moving the same way', () => {
  const [a, b] = [arm(), hand()];
  const animated = updateItem(withLayers(a, b), b.id, (it) => { const two = toggleKeysAt(toggleKeysAt(it, 0), 2); return { ...two, keys: { ...two.keys, position: [two.keys.position[0], { ...two.keys.position[1], v: [0, 0.4] }] } }; });
  const moved = setPose(linkTo(animated, b.id, a.id, 0), a.id, { rotation: [30] });
  const free = unlink(moved, b.id, 1);
  [0, 0.6, 2].forEach((t) => near(poseOf(free, b.id, t).position[1], poseOf(moved, b.id, t).position[1]));
});
const jointBox = { width: 0.6, height: 0.3 };
const frame = { width: 900, height: 1600 };
test('moving a turning point, or flipping, leaves followers where they are', () => {
  const [a, b] = [arm(), hand()];
  const turned = setPose(linkTo(withLayers(a, b), b.id, a.id, 0), a.id, { rotation: [40], scale: [0.5] });
  const size = { width: jointBox.width * frame.width, height: jointBox.height * frame.height };
  const before = poseOf(turned, b.id);
  for (const change of [(it) => movePivot(it, 0, [0.1, 0.5], size, frame), (it) => flipItem({ ...it, pivot: [0.2, 0.5] }, 0, size, frame)]) {
    const after = poseOf(changeJoint(turned, a.id, change, 0), b.id);
    ['position', 'rotation', 'scale'].forEach((prop) => after[prop].forEach((v, i) => near(v, before[prop][i])));
  }
});
test('followers stay with a layer that is split or frozen', () => {
  const [a, b] = [{ ...arm(), duration: 4 }, { ...hand(), duration: 4 }];
  const moving = { ...a, keys: { position: [{ t: 0, v: [0, 0] }, { t: 4, v: [0.4, 0] }].map((key) => ({ ...key, ease: { kind: 'bezier', p: [0, 0, 1, 1] } })) } };
  const project = linkTo(withLayers(moving, b), b.id, a.id, 0);
  const { project: cut, rightId } = splitItem(project, a.id, 2);
  [0.5, 1.9, 2.1, 3.5].forEach((t) => near(poseOf(cut, b.id, t).position[0], poseOf(project, b.id, t).position[0]));
  const { project: frozen } = freezeAt(project, a.id, 2, picture('p3'), 1);
  near(poseOf(frozen, b.id, 2.5).position[0], poseOf(project, b.id, 2).position[0]);
  near(poseOf(frozen, b.id, 3.5).position[0], poseOf(project, b.id, 2.5).position[0]);
  const left = removeItem(releaseFollowers(cut, a.id, 3), a.id);
  same(left.layers.find(({ id }) => id === b.id).link.id, rightId);
  near(poseOf(left, b.id, 3.5).position[0], poseOf(project, b.id, 3.5).position[0]);
  same(possibleLeaders(cut, rightId).length, 0);
  same('partOf' in duplicateItem(cut, rightId).project.layers.at(-1), false);
});
test('a recorded finger path lands where the finger was', () => {
  const [now, from] = [{ position: [0.1, -0.2], rotation: [90], scale: [0.5] }, { position: [0, 0.1], rotation: [10], scale: [1.2] }];
  const seen = { position: [0.3, 0.25], rotation: [35], scale: [0.8] };
  const back = followedPose(ownPose(seen, now, from, 9 / 16), now, from, 9 / 16);
  Object.entries(seen).forEach(([prop, values]) => values.forEach((v, i) => near(back[prop][i], v)));
});
test('drawings added or held longer all get their turn', () => {
  const eight = { ...book(8), duration: 0.8 };
  near(withPages(eight, [...eight.pages.ids, ...eight.pages.ids]).duration, 1.6);
  near(holdPage({ ...book(4, { play: 'once' }) }, 1).duration, 0.5);
  near(setPageRate(eight, 5).duration, 1.6);
  near(setPagePlay(eight, 'swing').duration, 1.4);
  near(withPages({ ...eight, duration: 0.4 }, [...eight.pages.ids, 'p1']).duration, 0.4);
});
test('a drawing nobody trimmed keeps its natural length at any speed', () => {
  const there = [6, 3, 1, 4, 10].reduce((item, rate) => setPageRate(item, rate), book(24));
  near(there.duration, book(24).duration);
  near(removePage(holdPage(book(4, { play: 'once' }), 1), 1).duration, 0.4);
});
test('a background made for a drawing lasts exactly as long', () => {
  const { start, ...drawing } = { ...book(24), transition: null };
  const alone = { ...withLayers(), clips: [drawing] };
  const backed = putBehind(alone, drawing.id, createCard({ style: 'plain' }));
  const slower = changeFlipbook(backed, drawing.id, (it) => setPagePlay(setPageRate(it, 2), 'swing'));
  near(slower.layers[0].duration, 23);
  near(slower.clips[0].duration, 23);
  const back = changeFlipbook(slower, drawing.id, (it) => setPagePlay(setPageRate(it, 10), 'loop'));
  same([back.layers[0].duration, back.clips[0].duration].map((n) => n.toFixed(3)), Array(2).fill(drawing.duration.toFixed(3)));
});
test('words and hands that end with a drawing keep ending with it', () => {
  const { start, ...drawing } = { ...book(24), transition: null };
  const words = { ...createText('hi', 1), duration: drawing.duration - 1 };
  const early = { ...createText('yo', 0), duration: 2 };
  const backed = putBehind({ ...withLayers(words, early), clips: [drawing] }, drawing.id, createCard({ style: 'plain' }));
  const ends = (project) => [words, early].map(({ id }) => { const layer = project.layers.find((one) => one.id === id); return Number((layer.start + layer.duration).toFixed(3)); });
  const slower = changeFlipbook(backed, drawing.id, (it) => setPageRate(it, 5));
  same(ends(slower), [Number(slower.clips[0].duration.toFixed(3)), 2]);
  same(ends(changeFlipbook(slower, drawing.id, (it) => setPageRate(it, 10))), ends(backed));
});
test('a turning point on a repeating or dancing layer never shifts it', () => {
  const swing = { ...arm(), duration: 9, repeat: 'swing', dance: { id: 'rock', every: 1, strength: 1 }, keys: { rotation: [{ t: 0, v: [0] }, { t: 1, v: [70] }].map((key) => ({ ...key, ease: { kind: 'bezier', p: [0, 0, 1, 1] } })) } };
  const project = withLayers(swing);
  const size = { width: 500, height: 480 };
  for (const t of [0.4, 1.3, 2.6, 5.9]) {
    const moved = changeJoint(project, swing.id, (it) => movePivot(it, t, [0.1, 0.8], size, frame, ownPoseInProject(project, it, t, t)), t);
    const corners = (version) => [[0, 0], [1, 1]].map((spot) => pictureToFrame(poseOf(version, swing.id, t), size, frame, version.layers[0].pivot, spot));
    corners(moved).forEach((spot, i) => { near(spot.x / 900, corners(project)[i].x / 900); near(spot.y / 1600, corners(project)[i].y / 1600); });
  }
});
test('the resize handle never covers the middle of a small picture', () => {
  const free = (point) => point;
  const middle = { x: 100, y: 100 };
  for (const [width, height, turn] of [[4, 4, 0], [30, 30, 1], [60, 20, 2]]) {
    const spot = gripSpot({ middle, width, height, turn, keep: free });
    if (Math.hypot(spot.x - 100, spot.y - 100) < 43.9) throw new Error(`too close at ${width}`);
    same([isForGrip(middle, spot, middle), isForGrip({ x: 110, y: 112 }, spot, middle), isForGrip(spot, spot, middle)], [false, false, true]);
  }
  const wide = { middle, width: 200, height: 100, turn: 0, keep: free };
  same(gripSpot(wide), { corner: [1, 1], x: 200, y: 150 });
  for (const joint of [{ x: 200, y: 150 }, { x: 260, y: 190 }]) {
    const spot = gripSpot({ ...wide, joint });
    if ((spot.x - 100) * (spot.x - joint.x) + (spot.y - 100) * (spot.y - joint.y) <= 0) throw new Error('outwards would shrink');
  }
  same(gripSpot({ ...wide, held: [-1, 1] }).corner, [-1, 1]);
  const cornered = gripSpot({ middle, width: 30, height: 30, turn: 0, keep: ({ x, y }) => ({ x: Math.min(x, 105), y: Math.min(y, 105) }) });
  if (Math.hypot(cornered.x - 100, cornered.y - 100) < 31) throw new Error('stuck under the picture');
});
test('sizing from close to the turning point never leaps', () => {
  same(sizeAndTurn({ size: 100, angle: 0 }, { size: 150, angle: 20 }), { grow: 1.5, turn: 20 });
  const close = sizeAndTurn({ size: 2, angle: 0 }, { size: 40, angle: 170 });
  same([close.grow < 2.1, close.turn], [true, 0]);
  same([isMeant({ grow: 1.4, turn: 2 }), isMeant({ grow: 1.01, turn: -9 })], [{ scale: true, rotation: false }, { scale: false, rotation: true }]);
});
test('words over the end of a drawing never play over nothing', () => {
  const { start, ...drawing } = { ...book(24), transition: null };
  const end = drawing.duration;
  const last = { ...createText('a', end - 0.6), duration: 0.6 };
  const inside = { ...createText('b', end - 1), duration: 0.8 };
  const whole = { ...createText('c', 0), duration: end };
  const project = { ...withLayers(last, inside, whole), clips: [drawing] };
  for (const rate of [12, 14, 20, 30]) {
    const next = changeFlipbook(project, drawing.id, (it) => setPagePlay(setPageRate(it, rate), 'once'));
    near(projectDuration(next), next.clips[0].duration, 0.011);
    same(next.layers.every((layer) => layer.duration > 0.49), true);
  }
});
test('lines over a drawing never move or overlap when it plays faster', () => {
  const { start, ...drawing } = { ...setPageRate(book(12), 2), transition: null };
  const lines = [0, 2, 4].map((t) => ({ ...createText(String(t), t), duration: 2 }));
  const project = { ...withLayers(...lines), clips: [drawing] };
  const spans = (version) => version.layers.map((layer) => [layer.start, layer.duration]);
  const at = (from, rate) => changeFlipbook(from, drawing.id, (it) => setPageRate(it, rate));
  for (const rate of [3, 4, 12, 30]) {
    const fast = at(project, rate);
    same([spans(fast), isPlayingOn(fast.clips[0])], [spans(project), true]);
    near(projectDuration(fast), 6);
    const back = at(fast, 2);
    same(spans(back), spans(project));
    near(back.clips[0].duration, 6);
    same(isPlayingOn(back.clips[0]), false);
  }
  const freed = { ...at(project, 4), layers: [] };
  near(at(freed, 3).clips[0].duration, 4);
  const early = { ...project, layers: lines.slice(0, 2) };
  near(at(early, 3).clips[0].duration, 4);
  same(spans(at(early, 4)), spans(early));
});
test('words that began before a drawing still end with it', () => {
  const { start, ...drawing } = { ...setPageRate(book(12), 2), transition: null };
  const before = { ...createClip(picture('p1')), duration: 3, transition: null };
  const words = { ...createText('all along', 1), duration: 8 };
  const early = { ...createText('nearly', 1), duration: 5.5 };
  const at = (project, rate) => changeFlipbook(project, drawing.id, (it) => setPageRate(it, rate));
  const project = { ...withLayers(words), clips: [before, drawing] };
  const fast = at(project, 4);
  same([projectDuration(fast), fast.layers[0].duration], [6, 5]);
  near(at(fast, 2).layers[0].duration, 8);
  const held = at({ ...project, layers: [early] }, 4);
  same([projectDuration(held), held.layers[0].duration], [9, 5.5]);
});
test('a slowed drawing over a longer clip goes back to its own length', () => {
  const project = { ...withLayers(book(24)), clips: [{ ...createClip(picture('p1')), duration: 10 }] };
  const id = project.layers[0].id;
  const at = (from, rate) => changeFlipbook(from, id, (it) => setPageRate(it, rate));
  const slow = at(project, 1);
  near(slow.layers[0].duration, 10);
  near(at(at(slow, 2), 10).layers[0].duration, project.layers[0].duration);
  const trimmed = updateItem(slow, id, (it) => ({ ...it, duration: 8 }));
  near(at(trimmed, 10).layers[0].duration, 8);
});
test('a follower glides over a gap in its leader', () => {
  const steady = { kind: 'bezier', p: [0, 0, 1, 1] };
  const moving = { ...arm(), duration: 6, keys: { position: [{ t: 0, v: [0, 0], ease: steady }, { t: 6, v: [0.6, 0], ease: steady }] } };
  const project = withLayers(moving, { ...hand(), duration: 8 });
  const linked = linkTo(project, project.layers[1].id, moving.id, 0);
  const x = (version, t) => poseOf(version, project.layers[1].id, t).position[0];
  const first = splitItem(linked, moving.id, 2);
  const second = splitItem(first.project, first.rightId, 4);
  const gone = removeItem(releaseFollowers(second.project, first.rightId, 3), first.rightId);
  for (const t of [1, 2, 3, 4, 5]) near(x(gone, t), x(linked, t));
  const { project: frozen, stillId } = freezeAt(linked, moving.id, 2, picture('p3'), 1);
  const thawed = removeItem(frozen, stillId);
  for (const t of [2, 2.4, 2.99, 3]) near(x(thawed, t), x(linked, 2));
  near(x(thawed, 4), x(linked, 3));
});
test('a drawing over other clips never outlasts them', () => {
  const project = { ...withLayers(book(24)), clips: [{ ...createClip(picture('p1')), duration: 6 }] };
  near(changeFlipbook(project, project.layers[0].id, (it) => setPageRate(it, 1)).layers[0].duration, 6);
  same(showsAllPages(changeFlipbook(project, project.layers[0].id, (it) => setPageRate(it, 1)).layers[0]), false);
});
test('a turning point on one piece of a leader moves no follower, at any time', () => {
  const [a, b] = [{ ...arm(), duration: 4 }, { ...hand(), duration: 4 }];
  const turning = { ...a, keys: { rotation: [{ t: 0, v: [0] }, { t: 4, v: [80] }].map((key) => ({ ...key, ease: { kind: 'bezier', p: [0, 0, 1, 1] } })) } };
  const { project, rightId } = splitItem(linkTo(withLayers(turning, b), b.id, a.id, 0), a.id, 2);
  const moved = changeJoint(project, rightId, (it) => movePivot(it, 1, [0.1, 0.4], { width: 500, height: 480 }, frame), 3);
  [0, 1, 1.9, 3].forEach((t) => poseOf(moved, b.id, t).position.forEach((v, i) => near(v, poseOf(project, b.id, t).position[i])));
});
test('a clip cut short by lifting it keeps its speed', () => {
  const footage = { id: 'v', kind: 'video', width: 100, height: 100, duration: 20, name: 'v' };
  const fast = { ...createClip(footage), duration: 5, ramp: [[0, 0.4], [0.5, 2], [1, 0.4]] };
  const project = { ...withLayers(), clips: [fast, { ...createClip(picture('p1')), duration: 2 }] };
  project.media.v = footage;
  const [lifted] = liftClip(project, fast.id).layers;
  near(lifted.duration, 2);
  [0, 1, 1.9].forEach((t) => near(sourceTimeAt(lifted, t), sourceTimeAt(fast, t)));
});
test('sharing an effect keeps the share of the clip it shows for', () => {
  const [long, short] = [4, 1].map((duration) => ({ ...createClip(picture('p1')), duration }));
  const project = { ...withLayers(), clips: [{ ...long, effects: [{ ...createEffect('glow', 0.5), span: [2, 4] }] }, short] };
  same(shareEffects(project, long.id, new Set(['glow'])).clips[1].effects[0].span, [0.5, 1]);
});
test('undo and redo still count as needing something', () => {
  const store = createProjectStore(withLayers());
  store.apply((project) => ({ ...project, name: 'with it' }));
  store.undo();
  same([store.couldShow(({ name }) => name === 'with it'), store.couldShow(({ name }) => name === 'never')], [true, false]);
});
test('two layers never follow each other in a circle', () => {
  const [a, b, c] = [arm(), hand(), { ...createLayer(picture('p2'), 0) }];
  const chain = linkTo(linkTo(withLayers(a, b, c), b.id, a.id, 0), c.id, b.id, 0);
  same(possibleLeaders(chain, a.id).length, 0);
  same(possibleLeaders(chain, c.id).map(({ id }) => id), [a.id, b.id]);
  const broken = { ...chain, layers: chain.layers.map((layer) => (layer.id === a.id ? { ...layer, link: { id: c.id, from: layer.pose } } : layer)) };
  poseOf(broken, a.id);
});
test('a finger moves a following layer exactly as far as it goes', () => {
  const from = { position: [0, 0], rotation: [0], scale: [1] };
  const step = ownStep([0.1, 0], { position: [0, 0], rotation: [90], scale: [2] }, from, 9 / 16);
  near(step[0], 0); near(step[1], -0.1 * (9 / 16) / 2);
});

test('a drawing gets a background behind it, for as long as it lasts', () => {
  const clip = (extra) => ({ ...createClip(picture('p1')), ...extra });
  const [first, drawing, last] = [clip({ duration: 2 }), clip({ duration: 4, pages: createPages(['p1']), transition: { type: 'fade', duration: 0.5 } }), clip({ duration: 1 })];
  const project = { ...withLayers(arm()), clips: [first, drawing, last] };
  same([first, drawing].map((item) => isSeeThrough(project, item)), [false, true]);
  const card = createCard({ style: 'plain' });
  const next = putBehind(project, drawing.id, card);
  same(next.clips.map(({ id, duration, transition }) => [id, duration, transition?.type ?? null]), [[first.id, 2, null], [card.id, 4, 'fade'], [last.id, 1, null]]);
  same([next.layers[0].id, next.layers[0].start, 'transition' in next.layers[0], next.layers.length], [drawing.id, 2, false, 2]);
});
test('a clip can be lifted over the others and put back', () => {
  const clips = [3, 2, 1].map((duration) => ({ ...createClip(picture('p1')), duration }));
  const project = { ...withLayers(), clips };
  const lifted = liftClip(project, clips[1].id);
  same([lifted.clips.length, lifted.layers[0].start, lifted.layers[0].duration], [2, 2, 2]);
  same(lowerLayer(lifted, clips[1].id, 1, 0).clips.map(({ id }) => id), clips.map(({ id }) => id));
  const alone = liftClip({ ...project, clips: clips.slice(0, 1) }, clips[0].id);
  same([alone.clips.length, alone.layers[0].start, alone.layers[0].duration], [0, 0, 3]);
});
test('crops keep a shape and stay inside the picture', () => {
  same(cropToRatio(1, 2), [0.25, 0, 0.5, 1]);
  same(slideCrop([0.25, 0, 0.5, 1], 2, 1), [0.5, 0, 0.5, 1]);
  const locked = dragCorner([0, 0, 1, 1], 'se', -0.5, 0, 0.5);
  near(locked[2] / locked[3], 0.5);
  const free = dragCorner([0.2, 0.2, 0.6, 0.6], 'nw', -1, 0.3);
  near(free[0], 0); near(free[1], 0.5); near(free[2], 0.8); near(free[3], 0.3);
  same(tidyCrop([0, 0, 1, 1]), null);
});
test('erasing leaves no specks and fades a blended outline', () => {
  const [width, height] = [12, 6];
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  const paint = (x, y, v) => pixels.set([v, v, v, 255], (y * width + x) * 4);
  paint(2, 2, 90);
  for (let y = 0; y < height; y += 1) { paint(6, y, 128); for (let x = 7; x < width; x += 1) paint(x, y, 0); }
  const mask = eraseArea({ pixels, width, height }, new Uint8ClampedArray(width * height).fill(255), 0, 0, 0.12);
  same(mask[2 * width + 2], 0);
  same([mask[6] > 20 && mask[6] < 128, mask[7], mask[11]], [true, 255, 255]);
});
test('erasing an area stops at a different colour', () => {
  const pixels = new Uint8ClampedArray(25 * 4).fill(255);
  for (let y = 0; y < 5; y += 1) pixels.set([0, 0, 0, 255], (y * 5 + 2) * 4);
  const mask = eraseArea({ pixels, width: 5, height: 5 }, new Uint8ClampedArray(25).fill(255), 0, 0, 0.1);
  same([...mask.slice(0, 5)], [0, 0, 255, 255, 255]);
  same(eraseArea({ pixels, width: 5, height: 5 }, mask, 0, 0, 0.1), null);
});

test('drawn letters find their words, even across wrapped lines', () => {
  const find = createWordFinder('one  two\nsix');
  same([...'onetwosix'].map(find), [0, 0, 0, 1, 1, 1, 2, 2, 2]);
  const spaced = createWordFinder('a b');
  same(['a', ' ', 'b'].map(spaced), [0, 0, 1]);
});
test('word colours stay on their words while she types', () => {
  same(carryWordColours('red sky', 'the red sky', { 0: '#f00' }), { 1: '#f00' });
  same(carryWordColours('red sky', 'red blue sky', { 1: '#00f' }), { 2: '#00f' });
  same(carryWordColours('red sky', 'redd sky', { 0: '#f00' }), { 0: '#f00' });
  same(carryWordColours('red sky', 'red', { 0: '#f00', 1: '#00f' }), { 0: '#f00' });
});
test('letters leave in time and are gone at the end', () => {
  LETTER_EXITS.filter(({ to }) => to).forEach((exit) => {
    same([0, 9].map((i) => leavingState(exit, i, 10, 3, 6).alpha), [1, 1]);
    [0, 9].forEach((i) => near(leavingState(exit, i, 10, 0, 6).alpha, 0));
    near(exitSeconds(exit, 500, 2), 1);
  });
});
test('only the end of a split text leaves', () => {
  const layer = { ...createText('hello', 0), letterExit: 'rise' };
  same(splitItem(withLayers(layer), layer.id, 1).project.layers.map(({ letterExit }) => letterExit), ['none', 'rise']);
});

test('an effect for part of a clip stays on the same moments', () => {
  const layer = { ...createLayer(picture('p0'), 0), effects: [{ ...createEffect('glow', 1), span: [1, 2] }] };
  same([0.9, 1, 1.9, 2].map((t) => isShowing(layer.effects[0], t)), [false, true, true, false]);
  same(splitItem(withLayers(layer), layer.id, 1.5).project.layers.map(({ effects }) => effects[0].span), [[1, 2], [-0.5, 0.5]]);
  same(setSpeed(withLayers(layer), layer.id, 2).layers[0].effects[0].span, [0.5, 1]);
  same(setSpanEnd({}, 'from', 1, 3), [1, 3]);
  same(setSpanEnd({ span: [0, 1] }, 'from', 3, 5), [3, 4]);
  same(setSpanEnd({ span: [0, 2] }, 'from', 4, 5), [4, 5]);
  same(setSpanEnd({ span: [2, 3] }, 'to', 1.5, 5), [0.5, 1.5]);
  same(setSpanEnd({ span: [1, 2] }, 'to', 1.5, 5), [1, 1.5]);
});
test('an older edit gains the new parts and loses nothing', () => {
  const { pages, crop, link, letterExit, wordColours, ...old } = createText('hi', 0);
  const { project } = upgradeProject({ ...createProject('x', '9:16'), version: 3, layers: [old] });
  same([project.layers[0].letterExit, project.layers[0].wordColours, project.layers[0].pages, project.layers[0].text], ['none', {}, null, 'hi']);
});
report();
