import { isSeeThrough } from './laneMoves.js';
import { usualFraming } from './usualFraming.js';
import { aspectRatio } from './videoShape.js';

function usualFor(project, clip) {
  if (clip?.kind === 'card') return { framing: 'fill', mirrorEdges: true };
  const media = clip && !clip.pages && project.media[clip.mediaId];
  return media ? usualFraming(media, aspectRatio(project.aspect), { crop: clip.crop, seeThrough: isSeeThrough(project, clip) }) : null;
}

export function keepUsualFraming(before, after) {
  const clips = after.clips.map((clip) => {
    const old = before.clips.find(({ id }) => id === clip.id);
    const [was, now] = [usualFor(before, old), usualFor(after, clip)];
    return was && now && old.framing === was.framing && old.mirrorEdges === was.mirrorEdges ? { ...clip, ...now } : clip;
  });
  return { ...after, clips };
}

export const changeVideoSize = (project, aspect) => keepUsualFraming(project, { ...project, aspect });
