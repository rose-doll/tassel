import { APP } from '../config/appConfig.js';
import { openFrames } from './footageTrack.js';

const PATIENCE_MS = 15000;

export async function canBeSaved(blob, size, patienceMs = PATIENCE_MS) {
  let reader = null;
  let over = false;
  let timer = 0;
  async function decodeOne() {
    const opened = await openFrames(blob, [0], size, APP.previewLongSide);
    if (over) { await opened.close(); return true; }
    reader = opened;
    try { return Boolean(await reader.next()); } finally { await reader.close(); }
  }
  const outOfPatience = new Promise((resolve) => { timer = setTimeout(resolve, patienceMs, true); });
  const decoded = decodeOne().catch(decodeOne).catch((error) => { console.warn('No picture could be decoded', error); return false; });
  try {
    return await Promise.race([decoded, outOfPatience]);
  } finally {
    over = true;
    clearTimeout(timer);
    await reader?.close();
  }
}
