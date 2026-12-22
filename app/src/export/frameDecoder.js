import { CanvasSink } from 'mediabunny';
import { openFootage } from '../media/footageTrack.js';
import { sceneAt, sceneEntries, sourceTimeAt } from '../core/timelineMath.js';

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

async function openReader({ item, times }, project, media, longSide) {
  const blob = media.blobOf(item.mediaId);
  if (!blob) return null;
  const { input, track } = await openFootage(blob).catch((cause) => {
    throw new Error(`This device cannot read "${project.media[item.mediaId].name}" for saving.`, { cause });
  });
  const first = await track.getFirstTimestamp();
  const { width, height } = project.media[item.mediaId];
  const shrink = Math.min(1, longSide / Math.max(width, height));
  const sink = new CanvasSink(track, { width: Math.round(width * shrink), height: Math.round(height * shrink), fit: 'fill', poolSize: 3 });
  return { input, frames: sink.canvasesAtTimestamps(times.map((t) => Math.max(t, first))) };
}

export function createFrameDecoder({ project, media, frameCount, fps, longSide }) {
  const plan = timesPerItem(project, frameCount, fps);
  const readers = new Map();
  const current = new Map();

  async function close(id) {
    const reader = readers.get(id);
    readers.delete(id);
    current.delete(id);
    await reader?.frames.return?.();
    reader?.input.dispose?.();
  }

  return {
    async advance(t) {
      const visible = sceneEntries(sceneAt(project, t)).filter(({ item }) => item.kind === 'video');
      const ids = new Set(visible.map(({ item }) => item.id));
      await Promise.all([...readers.keys()].filter((id) => !ids.has(id)).map(close));
      await Promise.all(visible.map(async ({ item }) => {
        if (!readers.has(item.id)) readers.set(item.id, await openReader(plan.get(item.id), project, media, longSide));
        const step = await readers.get(item.id)?.frames.next();
        if (step?.value) current.set(item.id, step.value.canvas);
      }));
    },
    frameOf(item) {
      const canvas = current.get(item.id);
      return canvas ? { source: canvas, width: canvas.width, height: canvas.height } : null;
    },
    destroy: () => Promise.all([...readers.keys()].map(close)),
  };
}
