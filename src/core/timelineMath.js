import { timesOfTappedBeat } from './tappedBeat.js';
import { rampProgress, rampRate } from './speedRamp.js';

const LAST_FRAME = 0.04;
const LAST_MOMENT = 1 / 60;
const SAME_BEAT = 0.002;
export const LANES = ['clips', 'layers', 'songs'];

export function layoutClips(project) {
  let start = 0;
  return project.clips.map((clip, index) => {
    const entry = { clip, index, start, end: start + clip.duration };
    start = entry.end;
    return entry;
  });
}

export const mainEnd = (project) => project.clips.reduce((sum, clip) => sum + clip.duration, 0);
const latestEnd = (items) => items.reduce((max, item) => Math.max(max, item.start + item.duration), 0);

export function projectDuration(project) {
  const pictured = project.clips.length > 0 || project.layers.some((layer) => layer.kind !== 'text');
  const shown = Math.max(mainEnd(project), latestEnd(project.layers));
  return pictured ? shown : Math.max(shown, latestEnd(project.songs));
}

export function findItem(project, id) {
  for (const lane of LANES) {
    const index = project[lane].findIndex((item) => item.id === id);
    if (index >= 0) return { lane, index, item: project[lane][index] };
  }
  return null;
}

export function startOf(project, id) {
  const found = findItem(project, id);
  if (!found) return 0;
  if (found.lane !== 'clips') return found.item.start;
  return project.clips.slice(0, found.index).reduce((sum, clip) => sum + clip.duration, 0);
}

export function transitionLength(project, index) {
  const [from, to] = [project.clips[index], project.clips[index + 1]];
  return from?.transition && to ? Math.min(from.transition.duration, from.duration, to.duration) : 0;
}

export function sceneAt(project, t) {
  const layout = layoutClips(project);
  const layers = project.layers
    .filter((item) => t >= item.start && t < item.start + item.duration)
    .map((item) => ({ item, localT: t - item.start }));
  let index = layout.findIndex((entry) => t < entry.end);
  if (index < 0) return { from: null, to: null, transition: null, progress: 0, layers };
  if (index > 0) {
    const half = transitionLength(project, index - 1) / 2;
    if (half && t < layout[index].start + half) index -= 1;
  }
  const entry = layout[index];
  const from = { item: entry.clip, localT: t - entry.start };
  const length = transitionLength(project, index);
  if (!length || t < entry.end - length / 2) return { from, to: null, transition: null, progress: 0, layers };
  const next = layout[index + 1];
  return {
    from,
    to: { item: next.clip, localT: t - next.start },
    transition: entry.clip.transition,
    progress: (t - (entry.end - length / 2)) / length,
    layers,
  };
}

export const sceneEntries = (scene) => [scene.from, scene.to, ...scene.layers].filter(Boolean);

export function sourceTimeAt(item, localT, mediaDuration = Infinity) {
  const lastMoment = Math.max(0, item.duration - LAST_MOMENT);
  const inside = Math.min(Math.max(localT, 0), lastMoment);
  const used = item.speed * item.duration * rampProgress(item.ramp, inside / item.duration);
  return Math.min(Math.max(item.trimStart + used, 0), Math.max(0, mediaDuration - LAST_FRAME));
}

export const playbackRateAt = (item, localT) =>
  item.speed * rampRate(item.ramp, Math.min(Math.max(localT / item.duration, 0), 1));

export function beatTimes(project) {
  const heard = project.songs.filter((song) => song.followed).flatMap((song) => (project.media[song.mediaId]?.beats ?? [])
    .map((beat) => song.start + (beat - song.trimStart) / song.speed)
    .filter((t) => t >= song.start - 1e-6 && t <= song.start + song.duration + 1e-6));
  return [...heard, ...timesOfTappedBeat(project.tappedBeat, projectDuration(project))].sort((a, b) => a - b)
    .filter((t, i, all) => !i || t - all[i - 1] > SAME_BEAT);
}

export function beatPulse(beats, t, fadeSeconds) {
  if (!beats.length) return 1;
  let last = -Infinity;
  for (const beat of beats) {
    if (beat > t + 0.02) break;
    last = beat;
  }
  return Math.max(0, 1 - (t - last) / fadeSeconds) ** 2;
}

export function snapTime(t, points, reach) {
  let best = t;
  let distance = reach;
  for (const point of points) {
    if (Math.abs(point - t) < distance) {
      best = point;
      distance = Math.abs(point - t);
    }
  }
  return best;
}

export function snapPoints(project, exceptId) {
  const edges = layoutClips(project).filter((e) => e.clip.id !== exceptId).flatMap((e) => [e.start, e.end]);
  const floating = [...project.layers, ...project.songs]
    .filter((item) => item.id !== exceptId).flatMap((item) => [item.start, item.start + item.duration]);
  return [0, ...edges, ...floating, ...beatTimes(project)];
}

export function stripIndexAt(item, localT, { duration }, count) {
  const share = item.kind === 'image' ? 0 : sourceTimeAt(item, localT, duration) / duration;
  return Math.min(count - 1, Math.floor(share * count));
}
