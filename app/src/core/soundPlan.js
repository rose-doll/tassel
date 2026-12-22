import { SOUND } from '../config/soundSettings.js';
import { layoutClips, projectDuration } from './timelineMath.js';

export function soundPlan(project) {
  const end = projectDuration(project);
  const clips = layoutClips(project).map(({ clip, start }) => ({ item: clip, start }));
  const floating = [...project.layers, ...project.songs].map((item) => ({ item, start: item.start }));
  return [...clips, ...floating]
    .filter(({ item, start }) => !item.muted && item.volume > 0 && start < end && project.media[item.mediaId]?.hasAudio)
    .map(({ item, start }) => {
      const length = Math.min(item.duration, end - start);
      const cutOff = length < item.duration - 1e-3;
      const fadeOut = item.fadeOut || (cutOff ? SOUND.tidyEndSeconds : 0);
      const shrink = Math.min(1, length / Math.max((item.fadeIn ?? 0) + fadeOut, 1e-6));
      return { item, start, length, fadeIn: (item.fadeIn ?? 0) * shrink, fadeOut: fadeOut * shrink };
    });
}

export function gainAt({ item, length, fadeIn, fadeOut }, localT) {
  const rise = fadeIn ? Math.min(1, localT / fadeIn) : 1;
  const fall = fadeOut ? Math.min(1, (length - localT) / fadeOut) : 1;
  return item.volume * Math.max(0, Math.min(rise, fall));
}

export const soundWindow = (item) => ({ from: item.trimStart, to: item.trimStart + item.speed * item.duration });

export const holdsWindow = (stretch, { from, to }) => stretch.from <= from + 1e-3 && stretch.to >= to - 1e-3;

export function soundWindows(project) {
  const windows = new Map();
  for (const { item } of soundPlan(project)) windows.set(item.mediaId, [...(windows.get(item.mediaId) ?? []), soundWindow(item)]);
  windows.forEach((list, id) => {
    const joined = [];
    for (const { from, to } of list.sort((a, b) => a.from - b.from)) {
      const last = joined.at(-1);
      if (last && from <= last.to + SOUND.spareSeconds * 2) last.to = Math.max(last.to, to); else joined.push({ from, to });
    }
    windows.set(id, joined);
  });
  return windows;
}
