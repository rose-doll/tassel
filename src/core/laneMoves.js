import { CUTTING_EFFECTS } from '../config/effects.js';
import { unlink } from './linkEdits.js';
import { insertClip, removeItem, trimEnd } from './projectEdits.js';
import { findItem, mainEnd, startOf } from './timelineMath.js';

export function isSeeThrough(project, item) {
  const details = project.media[item.mediaId];
  return Boolean(item.pages || details?.seeThrough || item.effects.some(({ type }) => CUTTING_EFFECTS.has(type)));
}

export function liftClip(project, id) {
  const start = startOf(project, id);
  const rest = removeItem(project, id);
  const end = mainEnd(rest) || Infinity;
  const fits = findItem(project, id).item.duration > end ? trimEnd(project, id, end) : project;
  const { transition, ...clip } = findItem(fits, id).item;
  return { ...rest, layers: [{ ...clip, mirrorEdges: false, start: Math.min(start, end - clip.duration) }, ...rest.layers] };
}

export function lowerLayer(project, id, index, t) {
  const { item: { start, partOf, ...layer } } = findItem(unlink(project, id, t), id);
  return insertClip(removeItem(project, id), { ...layer, transition: null }, index);
}

export function putBehind(project, id, background) {
  const { item } = findItem(project, id);
  const lifted = { ...item, mirrorEdges: false, start: startOf(project, id) };
  delete lifted.transition;
  return {
    ...project, layers: [lifted, ...project.layers],
    clips: project.clips.map((clip) => (clip.id === id ? { ...background, duration: item.duration, transition: item.transition } : clip)),
  };
}
