import { CanvasSink } from 'mediabunny';
import { openFootage } from './footageTrack.js';

export async function grabFrame(blob, t) {
  const { input, track } = await openFootage(blob);
  try {
    const found = await new CanvasSink(track).getCanvas(Math.max(t, await track.getFirstTimestamp()));
    if (!found) throw new Error('There is no picture at that moment.');
    return found.canvas;
  } finally {
    input.dispose?.();
  }
}
