import { containsPoint, frameToPicture, pictureToFrame } from '../core/layerTransform.js';
import { gripSpot, isForGrip, isMeant, sizeAndTurn } from '../core/gripPlace.js';
import { leaderPose, momentOf, ownPoseInProject, poseInProject, surroundings } from '../core/itemMotion.js';
import { changeJoint } from '../core/linkEdits.js';
import { ownStep } from '../core/layerLinks.js';
import { PROPERTIES, setValue, valueAt } from '../core/keyframes.js';
import { movePivot } from '../core/pivot.js';
import { updateItem } from '../core/projectEdits.js';
import { findItem, projectDuration, sceneAt, sceneEntries, startOf } from '../core/timelineMath.js';
import { cleanUp, el } from './elementBuilder.js';
import { glideFromWidth } from './motion.js';

const TAP_SLOP = 6;
const CENTRE_SNAP = 0.015;
const TURN_SNAP = 4;
const COVERS_ALL = 0.95;
const EDGE = 0.001;
const JOINT_SNAP = 0.03;
const DEGREES = 180 / Math.PI;
const GRIP_INSET = 22;

export function createPreviewStage(canvas, { store, session, sounds, getPlayer }) {
  const grip = el('span', { className: 'stage-grip', 'aria-hidden': 'true' });
  const joint = el('span', { className: 'stage-joint', hidden: true, 'aria-hidden': 'true' });
  const outline = el('div', { className: 'stage-outline', hidden: true });
  const view = el('div', { className: 'stage-view' }, canvas, outline, grip, joint);
  const node = el('div', { className: 'stage' }, view);
  const pointers = new Map();
  let gesture = null;
  let placed = null;
  let fitted = 0;
  let typeOnClick = false;

  function selection() {
    const found = findItem(store.project, session.state.selectedId);
    if (!found || found.lane === 'songs') return null;
    const localT = getPlayer().time - startOf(store.project, found.item.id);
    const atEnd = getPlayer().time >= projectDuration(store.project) - EDGE;
    const visible = localT >= 0 && (localT < found.item.duration || (atEnd && localT <= found.item.duration + EDGE));
    return { item: found.item, localT: Math.min(Math.max(localT, 0), found.item.duration), visible };
  }

  function fit() {
    const { frame } = getPlayer();
    if (!frame.width) return;
    const scale = Math.min(node.clientWidth / frame.width, node.clientHeight / frame.height);
    const width = Math.floor(frame.width * scale);
    view.style.width = `${width}px`;
    view.style.height = `${Math.floor(frame.height * scale)}px`;
    if (width !== fitted) glideFromWidth(view, fitted, width);
    fitted = width;
  }

  function placeGrip(shape) {
    const within = (n, room, inner) => Math.min(Math.max(n, (inner - room) / 2 + GRIP_INSET), (inner + room) / 2 - GRIP_INSET);
    const keep = ({ x, y }) => ({ x: within(x, node.clientWidth, view.clientWidth), y: within(y, node.clientHeight, view.clientHeight) });
    const spot = gripSpot({ ...shape, keep, held: gesture ? placed?.spot.corner : null });
    placed = { middle: shape.middle, spot };
    Object.assign(grip.style, { left: `${spot.x}px`, top: `${spot.y}px` });
  }

  function edges(middle, length, room, inner, stopAtEdge) {
    const [from, to] = [middle - length / 2, middle + length / 2];
    if (!stopAtEdge) return { from, size: length };
    const low = Math.max(from, (inner - room) / 2 + 1);
    return { from: low, size: Math.max(0, Math.min(to, (inner + room) / 2 - 1) - low) };
  }

  function refresh() {
    node.classList.toggle('asking', session.state.asking);
    node.classList.toggle('performing', session.state.performing);
    fit();
    const current = selection();
    const box = current?.visible && getPlayer().boxOf(current.item);
    outline.hidden = !box || getPlayer().playing || getPlayer().peeking || session.state.watching || session.state.performing;
    grip.hidden = outline.hidden;
    joint.hidden = outline.hidden || session.state.panel !== 'animate' || session.state.property !== 'rotation';
    if (!box) return;
    const pose = poseInProject(store.project, current.item, current.localT, getPlayer().time);
    const shrink = view.clientWidth / getPlayer().frame.width;
    const [width, height] = [box.width, box.height].map((n) => n * shrink * pose.scale[0]);
    const upright = Math.abs(pose.rotation[0]) < 0.01;
    const middle = pictureToFrame(pose, box, getPlayer().frame, current.item.pivot, [0.5, 0.5]);
    Object.assign(joint.style, { left: `${(0.5 + pose.position[0]) * 100}%`, top: `${(0.5 + pose.position[1]) * 100}%` });
    const across = edges(middle.x * shrink, width, node.clientWidth, view.clientWidth, upright);
    const down = edges(middle.y * shrink, height, node.clientHeight, view.clientHeight, upright);
    Object.assign(outline.style, {
      left: `${across.from}px`, width: `${across.size}px`,
      top: `${down.from}px`, height: `${down.size}px`,
      transform: `rotate(${pose.rotation[0]}deg)`,
    });
    placeGrip({
      middle: { x: middle.x * shrink, y: middle.y * shrink }, width, height, turn: pose.rotation[0] / DEGREES,
      joint: { x: (0.5 + pose.position[0]) * view.clientWidth, y: (0.5 + pose.position[1]) * view.clientHeight },
    });
  }

  const pointIn = (event) => {
    const box = view.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };

  function itemUnder({ x, y }) {
    const player = getPlayer();
    const entries = sceneEntries(sceneAt(store.project, Math.min(player.time, projectDuration(store.project) - EDGE))).reverse();
    return entries.find(({ item, localT }) => {
      const box = player.boxOf(item);
      const pose = poseInProject(store.project, item, localT, player.time);
      if (item.kind === 'overlay' && pose.scale[0] > COVERS_ALL) return false;
      return box && containsPoint(pose, box, player.frame, x, y, item.pivot);
    })?.item ?? null;
  }

  function change(values) {
    const { id, moments, step } = gesture;
    if (!Object.keys(values).length) return;
    store.apply((p) => updateItem(p, id, (item) =>
      Object.entries(values).reduce((next, [prop, v]) => setValue(next, prop, moments[prop], v), item)), step);
  }

  function startGesture(event) {
    const current = selection();
    if (!current?.visible) { gesture = null; return; }
    const moments = Object.fromEntries(PROPERTIES.map((prop) => [prop, momentOf(store.project, current.item, prop, current.localT)]));
    const pose = Object.fromEntries(PROPERTIES.map((prop) => [prop, valueAt(current.item, prop, moments[prop])]));
    const around = surroundings(store.project);
    const lead = leaderPose(current.item, current.localT, { ...around, startsAt: getPlayer().time - current.localT });
    const drawn = poseInProject(store.project, current.item, current.localT, getPlayer().time);
    gesture = { base: store.project, now: getPlayer().time, drawn, moments, meant: {}, item: current.item, id: current.item.id, localT: current.localT, pose, lead, ratio: around.ratio, step: `stage-${event.timeStamp}`, from: [...pointers.values()].map((p) => ({ ...p })) };
    if (event.target === joint) gesture.box = getPlayer().boxOf(current.item);
    const box = view.getBoundingClientRect();
    if (event.target === grip && isForGrip({ x: event.clientX - box.left, y: event.clientY - box.top }, placed.spot, placed.middle)) {
      gesture.centre = { x: box.left + box.width * (0.5 + drawn.position[0]), y: box.top + box.height * (0.5 + drawn.position[1]) };
    }
  }

  const between = (a, b) => ({ size: Math.hypot(a.x - b.x, a.y - b.y), angle: Math.atan2(a.y - b.y, a.x - b.x) * DEGREES });
  const snapTurn = (degrees) => {
    const square = Math.round(degrees / 90) * 90;
    return Math.abs(degrees - square) < TURN_SNAP ? square : degrees;
  };
  const snapCentre = (n) => (Math.abs(n) < CENTRE_SNAP && !gesture.lead && gesture.item.pivot.join() === '0.5,0.5' ? 0 : n);

  function resizeFrom(before, after) {
    const { grow, turn } = sizeAndTurn(before, after);
    const { pose, meant } = gesture;
    const now = isMeant({ grow, turn });
    meant.scale ||= now.scale;
    meant.rotation ||= now.rotation;
    change({
      ...(meant.scale && { scale: [Math.min(Math.max(pose.scale[0] * grow, 0.02), 12)] }),
      ...(meant.rotation && { rotation: [snapTurn(pose.rotation[0] + turn)] }),
    });
  }

  function dragJoint(pointer) {
    const { base, now, item, localT, drawn, box, step } = gesture;
    const { frame } = getPlayer();
    const { x, y } = pointIn({ clientX: pointer.x, clientY: pointer.y });
    const place = frameToPicture(drawn, box, frame, item.pivot, x, y);
    const settled = place.map((n) => (Math.abs(n - 0.5) < JOINT_SNAP ? 0.5 : n));
    store.apply(() => changeJoint(base, item.id, () => movePivot(item, localT, settled, box, frame, ownPoseInProject(base, item, localT, now)), now), step);
  }

  function onDown(event) {
    if (session.state.performing) {
      node.setPointerCapture(event.pointerId);
      session.touch('down', event.pointerId, pointIn(event));
      return;
    }
    if (pointers.size >= 2 || session.state.watching || session.state.asking || event.target.closest('button')) return;
    node.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    if (getPlayer().playing) getPlayer().pause();
    startGesture(event);
  }

  function onMove(event) {
    if (session.state.performing) { session.touch('move', event.pointerId, pointIn(event)); return; }
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!pointer.moved && Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) < TAP_SLOP) return;
    pointer.moved = true;
    if (!gesture) return;
    const now = [...pointers.values()];
    if (gesture.box) dragJoint(now[0]);
    else if (now.length === 2 && gesture.from.length === 2) {
      resizeFrom(between(...gesture.from), between(...now));
    } else if (gesture.centre) {
      resizeFrom(between(gesture.from[0], gesture.centre), between(now[0], gesture.centre));
    } else {
      const [x, y] = gesture.pose.position;
      const step = [(now[0].x - gesture.from[0].x) / view.clientWidth, (now[0].y - gesture.from[0].y) / view.clientHeight];
      const [dx, dy] = gesture.lead ? ownStep(step, gesture.lead, gesture.item.link.from, gesture.ratio) : step;
      const position = [snapCentre(x + dx), snapCentre(y + dy)];
      const centred = position.map((n) => n === 0).join();
      if (gesture.centred && centred !== gesture.centred && centred.includes('true')) sounds.play('snap');
      gesture.centred = centred;
      change({ position });
    }
  }

  function onClick(event) {
    if (session.state.asking) { session.givePoint(pointIn(event)); return; }
    if (session.state.watching) { getPlayer().toggle(); return; }
    if (!typeOnClick) return;
    typeOnClick = false;
    session.openPanel('text', { typing: true });
  }

  function onUp(event) {
    if (session.state.performing) { session.touch('up', event.pointerId, pointIn(event)); return; }
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    pointers.delete(event.pointerId);
    store.endStep();
    if (!pointer.moved && !pointers.size && event.type === 'pointerup' && !gesture?.centre && !gesture?.box) {
      const tapped = itemUnder(pointIn(event));
      if (tapped?.kind === 'text' && tapped.id === session.state.selectedId) typeOnClick = true;
      else session.select(tapped?.id ?? null);
    }
    if (pointers.size) startGesture(event); else { gesture = null; refresh(); }
  }

  const listeners = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['click', onClick]];
  listeners.forEach(([name, run]) => node.addEventListener(name, run));
  const watcher = new ResizeObserver(refresh);
  watcher.observe(node);
  const jobs = [() => watcher.disconnect(), session.subscribe(refresh)];

  return { node, refresh, destroy: () => cleanUp(jobs) };
}
