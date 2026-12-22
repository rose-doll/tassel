import { SOUND } from '../config/soundSettings.js';
import { holdsWindow } from '../core/soundPlan.js';
import { cropSound, decodeSound } from './soundDecoding.js';
import { soundExcerpt } from './soundExcerpt.js';

export function createSoundShelf(blobOf) {
  const kept = new Map();
  let queue = Promise.resolve();

  async function read(id, windows) {
    const blob = blobOf(id);
    const stretches = [];
    let whole = null;
    for (const { from, to } of windows) {
      const wide = { from: Math.max(0, from - SOUND.spareSeconds), to: to + SOUND.spareSeconds };
      const empty = { ...wide, buffer: null, offset: 0 };
      try {
        const part = blob && !whole && await soundExcerpt(blob, wide.from, wide.to, { longerThan: SOUND.wholeClipSeconds }).catch(() => null);
        if (blob && !part) whole ??= await decodeSound(blob);
        stretches.push(!blob ? empty : part ? { ...wide, buffer: await decodeSound(part.blob), offset: part.startsAt }
          : { ...wide, buffer: cropSound(whole, wide.from, wide.to), offset: wide.from });
      } catch (error) {
        console.warn('Sound could not be decoded', error);
        stretches.push(empty);
      }
    }
    return stretches;
  }

  async function fill(windows) {
    [...kept.keys()].filter((id) => !windows.has(id)).forEach((id) => kept.delete(id));
    for (const [id, wanted] of windows) {
      const useful = (kept.get(id) ?? []).filter((stretch) => wanted.some((window) => holdsWindow(stretch, window)));
      kept.set(id, useful);
      const missing = wanted.filter((window) => !useful.some((stretch) => holdsWindow(stretch, window)));
      if (missing.length) kept.set(id, [...useful, ...await read(id, missing)]);
    }
    return new Map(kept);
  }

  return {
    load(windows) {
      const turn = queue.then(() => fill(windows));
      queue = turn.catch(() => {});
      return turn;
    },
    clear: () => kept.clear(),
  };
}
