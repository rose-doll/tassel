import { holdTo, playOnTo } from './flipbook.js';
import { mainEnd, findItem, startOf } from './timelineMath.js';
import { trimEnd, updateItem } from './projectEdits.js';

const SAME = 0.01;
const LEAST_LEFT = 0.5;
const near = (a, b) => Math.abs(a - b) < SAME;

const backgroundOf = (project, item) => project.clips.find((clip) => clip.kind === 'card'
  && near(startOf(project, clip.id), item.start) && near(clip.duration, item.duration));

const endOf = (layer) => layer.start + layer.duration;

function layersOver(project, id, from, to) {
  const others = project.layers.filter((layer) => layer.id !== id);
  const ending = others.filter((layer) => near(endOf(layer), to));
  return { ending, inside: others.filter((layer) => endOf(layer) > from + SAME && endOf(layer) <= to - SAME) };
}

function hasRoomFor({ ending, inside }, end) {
  return inside.every((layer) => endOf(layer) <= end + SAME)
    && ending.every((layer) => end - layer.start >= Math.min(layer.duration, LEAST_LEFT) - SAME);
}

export function changeFlipbook(project, id, edit) {
  const { item, lane } = findItem(project, id);
  const edited = edit(item);
  const background = lane === 'clips' ? null : backgroundOf(project, item);
  if (lane !== 'clips' && !project.clips.length) return updateItem(project, id, () => edited);
  const start = startOf(project, id);
  const over = layersOver(project, id, start, start + item.duration);
  const next = hasRoomFor(over, start + edited.duration) ? edited : playOnTo(edited, item.duration);
  const together = (changed) => over.ending.reduce((result, layer) => trimEnd(result, layer.id, start + next.duration - layer.start), changed);
  if (lane === 'clips') return together(updateItem(project, id, () => next));
  if (background) {
    return together(updateItem(updateItem(project, id, () => next), background.id, (clip) => ({ ...clip, duration: next.duration })));
  }
  const end = Math.max(mainEnd(project), item.start + item.duration);
  return updateItem(project, id, () => holdTo(edited, end - item.start));
}
