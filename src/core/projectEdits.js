import { APP } from '../config/appConfig.js';
import { newId } from './projectModel.js';
import { shiftSpans, stretchSpans } from './effectSpans.js';
import { shiftKeys, stretchKeys } from './keyframes.js';
import { continuedOverlay } from './overlayEdits.js';
import { footageLimits, timingOfWindow } from './speedRamp.js';
import { beatTimes, findItem, layoutClips, snapTime, startOf } from './timelineMath.js';

const MIN = APP.minItemSeconds;
const clamp = (v, low, high) => Math.min(Math.max(v, low), high);
const mediaOf = (project, item) => project.media[item.mediaId];
const shiftMoments = (item, seconds) => shiftSpans(item.keys ? shiftKeys(item, seconds) : item, seconds);

export function updateItem(project, id, change) {
  const found = findItem(project, id);
  if (!found) return project;
  const next = change(found.item);
  return { ...project, [found.lane]: project[found.lane].map((item) => (item.id === id ? next : item)) };
}

export const addMedia = (project, media) => ({ ...project, media: { ...project.media, [media.id]: media } });
export const addFloating = (project, lane, item) => ({ ...project, [lane]: [...project[lane], item] });

const SHORTEST_VISIBLE = 1;
export function placeWithin(item, end) {
  if (!end || item.start + item.duration <= end) return item;
  if (end - item.start >= SHORTEST_VISIBLE) return { ...item, duration: end - item.start };
  const duration = Math.min(item.duration, end, SHORTEST_VISIBLE * 2);
  return { ...item, start: end - duration, duration };
}

export function insertClip(project, clip, index = project.clips.length) {
  const clips = [...project.clips];
  clips.splice(index, 0, clip);
  return { ...project, clips };
}

export function removeItem(project, id) {
  const found = findItem(project, id);
  return found ? { ...project, [found.lane]: project[found.lane].filter((item) => item.id !== id) } : project;
}

export function duplicateItem(project, id) {
  const found = findItem(project, id);
  if (!found) return { project, copyId: null };
  const { partOf, ...whole } = found.item;
  const copy = { ...whole, id: newId() };
  if (found.lane === 'clips') return { project: insertClip(project, copy, found.index + 1), copyId: copy.id };
  copy.start = found.item.start + found.item.duration;
  return { project: addFloating(project, found.lane, copy), copyId: copy.id };
}

export function moveInLane(project, id, step) {
  const found = findItem(project, id);
  if (!found) return project;
  const target = found.index + step;
  const list = [...project[found.lane]];
  if (target < 0 || target >= list.length) return project;
  [list[found.index], list[target]] = [list[target], list[found.index]];
  return { ...project, [found.lane]: list };
}

export function restack(project, id, steps) {
  const layer = project.layers.find((other) => other.id === id);
  if (!layer || !steps) return project;
  const meets = (other) => other.start < layer.start + layer.duration && layer.start < other.start + other.duration;
  const stack = project.layers.filter((other) => other.id === id || meets(other));
  const from = stack.indexOf(layer);
  const to = clamp(from + steps, 0, stack.length - 1);
  if (to === from) return project;
  const layers = project.layers.filter((other) => other.id !== id);
  layers.splice(layers.indexOf(stack[to]) + (to > from ? 1 : 0), 0, layer);
  return { ...project, layers };
}

export function moveClipTo(project, id, index) {
  const from = project.clips.findIndex((clip) => clip.id === id);
  if (from < 0 || from === index) return project;
  const clips = project.clips.filter((clip) => clip.id !== id);
  clips.splice(index, 0, project.clips[from]);
  return { ...project, clips };
}

export function splitItem(project, id, t) {
  const found = findItem(project, id);
  if (!found) return { project, rightId: null };
  const { item, lane, index } = found;
  const cut = t - startOf(project, id);
  if (cut < MIN || cut > item.duration - MIN) return { project, rightId: null };
  const left = {
    ...item, ...timingOfWindow(item, 0, cut),
    ...(lane === 'clips' ? { transition: null } : {}), ...('fadeOut' in item ? { fadeOut: 0 } : {}), ...(item.letterExit ? { letterExit: 'none' } : {}),
  };
  const right = {
    ...shiftMoments(item, -cut), id: newId(), ...timingOfWindow(item, cut, item.duration),
    ...(lane === 'clips' ? {} : { start: item.start + cut }), ...(lane === 'layers' ? { partOf: item.partOf ?? item.id } : {}), ...('fadeIn' in item ? { fadeIn: 0 } : {}),
    ...(item.kind === 'text' ? { letterOffset: (item.letterOffset ?? 0) + cut } : {}),
    ...(item.overlay ? { overlay: continuedOverlay(item.overlay, cut) } : {}),
  };
  const list = [...project[lane]];
  list.splice(index, 1, left, right);
  return { project: { ...project, [lane]: list }, rightId: right.id };
}

const hasFootage = (media) => Boolean(media) && media.kind !== 'image';
const limitsOf = (project, item) => {
  const media = mediaOf(project, item);
  return hasFootage(media) ? footageLimits(item, media.duration) : { earliest: -Infinity, latest: Infinity };
};
const windowOf = (project, item, from, to) =>
  (hasFootage(mediaOf(project, item)) || item.pages ? timingOfWindow(item, from, to) : { duration: to - from });

export const trimEnd = (project, id, duration) => updateItem(project, id, (item) => {
  const { latest } = limitsOf(project, item);
  return { ...item, ...windowOf(project, item, 0, clamp(duration, MIN, Math.max(MIN, latest))) };
});

export const trimStart = (project, id, delta) => updateItem(project, id, (item) => {
  const floating = item.start !== undefined;
  const { earliest } = limitsOf(project, item);
  const step = clamp(delta, Math.max(earliest, floating ? -item.start : -Infinity), item.duration - MIN);
  return {
    ...shiftMoments(item, -step),
    ...windowOf(project, item, step, item.duration),
    ...(floating ? { start: item.start + step } : {}),
    ...(item.overlay ? { overlay: continuedOverlay(item.overlay, step) } : {}),
  };
});

export const moveTo = (project, id, start) => updateItem(project, id, (item) => ({ ...item, start: Math.max(0, start) }));

export const setSpeed = (project, id, wanted) => updateItem(project, id, (item) => {
  const speed = Math.min(wanted, (item.speed * item.duration) / MIN);
  const factor = item.speed / speed;
  const base = stretchSpans(item.keys ? stretchKeys(item, factor) : item, factor);
  return { ...base, speed, duration: item.duration * factor };
});

export const setTransition = (project, id, transition) => updateItem(project, id, (clip) => ({ ...clip, transition }));

export const setEveryTransition = (project, transition) => ({
  ...project, clips: project.clips.map((clip) => ({ ...clip, transition })),
});

function beatGap(beats) {
  const gaps = beats.slice(1).map((beat, i) => beat - beats[i]).sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] ?? 0;
}

export function snapCutsToBeats(project) {
  const beats = beatTimes(project);
  const gap = beatGap(beats);
  const reach = gap / 2 + 1e-3;
  return layoutClips(project).reduce((current, { clip, end: wanted }) => {
    const start = startOf(current, clip.id);
    const furthest = start + limitsOf(current, clip).latest + 1e-4;
    const usable = beats.filter((beat) => beat > start + MIN * 2);
    const nearest = snapTime(wanted, usable, reach);
    const lastInReach = usable.findLast((beat) => beat <= furthest) ?? -Infinity;
    const end = nearest <= furthest ? nearest : furthest - lastInReach <= gap + 1e-3 ? lastInReach : furthest;
    return Math.abs(end - start - clip.duration) < 1e-4 ? current : trimEnd(current, clip.id, end - start);
  }, project);
}
