import { isShowing } from './effectSpans.js';
import { poseInProject } from './itemMotion.js';
import { addMedia, splitItem, updateItem } from './projectEdits.js';
import { newId } from './projectModel.js';
import { findItem, startOf } from './timelineMath.js';

const PLAIN_TIMING = { trimStart: 0, speed: 1, ramp: null };

export const replaceMedia = (project, id, details) => updateItem(addMedia(project, details), id, (item) => ({
  ...item, ...PLAIN_TIMING, kind: details.kind, mediaId: details.id, pages: null, crop: null, card: undefined,
  duration: details.kind === 'video' ? Math.min(item.duration, details.duration) : item.duration,
}));

export function freezeAt(project, id, t, details, seconds) {
  const { lane, item } = findItem(project, id);
  const cut = t - startOf(project, id);
  const { project: parted, rightId } = splitItem(project, id, t);
  const still = {
    ...item, ...PLAIN_TIMING, id: newId(), kind: 'image', mediaId: details.id, duration: seconds, link: null,
    pose: poseInProject(project, { ...item, dance: null }, cut, t), keys: {}, move: null, repeat: null, motionBlur: 0, muted: false,
    effects: item.effects.filter((effect) => isShowing(effect, cut)).map(({ span, ...effect }) => effect),
    ...(lane === 'clips' ? { transition: rightId ? null : item.transition } : { start: t, partOf: item.partOf ?? item.id }),
  };
  const before = !rightId && cut < item.duration / 2;
  if (before) Object.assign(still, lane === 'clips' ? { transition: null } : { start: item.start });
  const shifted = (other) => ({ ...other, start: other.start + seconds });
  const list = parted[lane].flatMap((other) => {
    if (other.id === rightId) return [still, lane === 'clips' ? other : shifted(other)];
    if (rightId || other.id !== id) return [other];
    if (before) return [still, lane === 'clips' ? other : shifted(other)];
    return [lane === 'clips' ? { ...other, transition: null } : other, still];
  });
  return { project: addMedia({ ...parted, [lane]: list }, details), stillId: still.id };
}

export const footageWindow = (item) => ({ from: item.trimStart, to: item.trimStart + item.speed * item.duration });

const mirrored = (ramp) => ramp && [...ramp].reverse().map(([u, speed]) => [1 - u, speed]);

export const playBackwards = (project, id, details) => updateItem(addMedia(project, details), id, (item) => ({
  ...item, mediaId: details.id, trimStart: 0, ramp: mirrored(item.ramp),
}));

export const playForwards = (project, id) => updateItem(project, id, (item) => {
  const { madeFrom, window } = project.media[item.mediaId];
  return { ...item, mediaId: madeFrom, trimStart: Math.max(0, window.to - footageWindow(item).to), ramp: mirrored(item.ramp) };
});

export const isBackwards = (project, item) => Boolean(project.media[item.mediaId]?.window);

export const swapPicture = (project, id, oldId, details) => updateItem(addMedia(project, details), id, (item) => ({
  ...item, mediaId: item.mediaId === oldId ? details.id : item.mediaId, mirrorEdges: item.mirrorEdges && !details.seeThrough,
  pages: item.pages && { ...item.pages, ids: item.pages.ids.map((page) => (page === oldId ? details.id : page)) },
}));
