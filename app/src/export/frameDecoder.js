import { sceneAt, sceneEntries, sourceTimeAt } from '../core/timelineMath.js';
import { openFrames } from '../media/footageTrack.js';
import { ExportInterrupted } from './exportInterrupted.js';

function timesPerItem(project, frameCount, fps) {
  const plan = new Map();
  for (let i = 0; i < frameCount; i += 1) {
    for (const { item, localT } of sceneEntries(sceneAt(project, i / fps))) {
      if (item.kind !== 'video') continue;
      if (!plan.has(item.id)) plan.set(item.id, { item, times: [] });
      plan.get(item.id).times.push(sourceTimeAt(item, localT, project.media[item.mediaId].duration));
    }
  }
  return plan;
}

export function createFrameDecoder({ project, media, frameCount, fps, longSide }) {
  const plan = timesPerItem(project, frameCount, fps);
  const readers = new Map();
  const current = new Map();
  const asked = new Map();
  let over = false;

  async function close(id) {
    const reader = readers.get(id);
    readers.delete(id);
    current.delete(id);
    await reader?.close();
  }

  async function readerOf({ id, mediaId }) {
    if (!readers.has(id)) {
      const blob = media.blobOf(mediaId);
      const reader = blob && await openFrames(blob, plan.get(id).times, project.media[mediaId], longSide);
      if (over) { await reader?.close(); return null; }
      readers.set(id, reader);
    }
    return readers.get(id);
  }

  async function moveOn(item) {
    try {
      const reader = await readerOf(item);
      const canvas = await reader?.next();
      if (canvas) current.set(item.id, canvas);
      asked.set(item.id, (asked.get(item.id) ?? 0) + 1);
      if (reader && !over && !current.has(item.id) && asked.get(item.id) === plan.get(item.id).times.length) throw new Error('No picture came out of the clip');
    } catch (cause) {
      const message = `This device cannot read "${project.media[item.mediaId].name}" for saving. Replace that clip or take it out, then export again.`;
      throw current.has(item.id) ? new ExportInterrupted(message, { cause }) : new Error(message, { cause });
    }
  }

  return {
    async advance(t) {
      const visible = sceneEntries(sceneAt(project, t)).filter(({ item }) => item.kind === 'video');
      const ids = new Set(visible.map(({ item }) => item.id));
      await Promise.all([...readers.keys()].filter((id) => !ids.has(id)).map(close));
      await Promise.all(visible.map(({ item }) => moveOn(item)));
    },
    frameOf(item) {
      const canvas = current.get(item.id);
      return canvas ? { source: canvas, width: canvas.width, height: canvas.height } : null;
    },
    destroy() {
      over = true;
      return Promise.all([...readers.keys()].map(close));
    },
  };
}
