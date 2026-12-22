import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';

const LOAD_LIMIT_MS = 5000;
const LABELS = ['primaries', 'transfer', 'matrix'];
const isLabelled = (colours) => LABELS.every((label) => colours?.[label]);

async function coloursOnScreen(blob) {
  const url = URL.createObjectURL(blob);
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' });
  let timer = 0;
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(reject, LOAD_LIMIT_MS);
      video.addEventListener('loadeddata', resolve, { once: true });
      video.addEventListener('error', reject, { once: true });
      video.src = url;
      video.load();
    });
    const frame = new VideoFrame(video);
    const colours = frame.colorSpace?.toJSON();
    frame.close();
    return isLabelled(colours) ? colours : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

const seen = new WeakMap();

async function matchScreenColours(track, blob) {
  const config = await track.getDecoderConfig();
  if (!config || isLabelled(config.colorSpace)) return;
  if (!seen.has(blob)) seen.set(blob, coloursOnScreen(blob));
  const colorSpace = await seen.get(blob);
  if (colorSpace) track.getDecoderConfig = async () => ({ ...config, colorSpace });
}

export async function openFootage(blob) {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw new Error('This device cannot read that video.');
    await matchScreenColours(track, blob);
    return { input, track };
  } catch (error) {
    input.dispose?.();
    throw error;
  }
}
