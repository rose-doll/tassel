import { holdTo } from './flipbook.js';
import { mainEnd, findItem, startOf } from './timelineMath.js';
import { moveTo, trimEnd, updateItem } from './projectEdits.js';

const SAME = 0.01;
const LEAST_LEFT = 0.5;
const near = (a, b) => Math.abs(a - b) < SAME;

const backgroundOf = (project, item) => project.clips.find((clip) => clip.kind === 'card'
  && near(startOf(project, clip.id), item.start) && near(clip.duration, item.duration));

function endBy(project, layer, from, end) {
  const left = end - layer.start;
  if (left >= Math.min(layer.duration, LEAST_LEFT)) return trimEnd(project, layer.id, left);
  const start = Math.max(from, end - layer.duration);
  const moved = moveTo(project, layer.id, start);
  return start + layer.duration > end + SAME ? trimEnd(moved, layer.id, end - start) : moved;
}

function keepLayersWith(project, id, { from, before, after }) {
  const endOf = (layer) => layer.start + layer.duration;
  const isLeftOver = (layer) => layer.start >= from - SAME && endOf(layer) < before && endOf(layer) > after + SAME;
  return project.layers.filter((layer) => layer.id !== id && (near(endOf(layer), before) || isLeftOver(layer)))
    .reduce((result, layer) => endBy(result, layer, from, after), project);
}

export function changeFlipbook(project, id, edit) {
  const { item, lane } = findItem(project, id);
  const next = edit(item);
  const start = startOf(project, id);
  const together = (changed) => keepLayersWith(changed, id, { from: start, before: start + item.duration, after: start + next.duration });
  if (lane === 'clips') return together(updateItem(project, id, () => next));
  if (!project.clips.length) return updateItem(project, id, () => next);
  const background = backgroundOf(project, item);
  if (background) {
    return together(updateItem(updateItem(project, id, () => next), background.id, (clip) => ({ ...clip, duration: next.duration })));
  }
  const end = Math.max(mainEnd(project), item.start + item.duration);
  return updateItem(project, id, () => holdTo(next, end - item.start));
}
