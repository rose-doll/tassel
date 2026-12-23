import { ALL_FORMATS, BlobSource, CanvasSink, EncodedPacketSink, Input } from 'mediabunny';
import { APP } from '../config/appConfig.js';
import { createVideoWaker } from './videoWaking.js';

const LOAD_LIMIT_MS = 5000;
const LABELS = ['primaries', 'transfer', 'matrix'];
const isLabelled = (colours) => LABELS.every((label) => colours?.[label]);

async function coloursOnScreen(blob) {
  const url = URL.createObjectURL(blob);
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' });
  const waker = createVideoWaker(video);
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
    waker.destroy();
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

export async function openFrames(blob, times, { width, height }, longSide) {
  const { input, track } = await openFootage(blob);
  try {
    const first = await track.getFirstTimestamp();
    const shrink = Math.min(1, longSide / Math.max(width, height));
    const sink = new CanvasSink(track, { width: Math.round(width * shrink), height: Math.round(height * shrink), fit: 'fill', poolSize: 3 });
    const wanted = times.map((t) => Math.max(t, first));
    const frames = sink.canvasesAtTimestamps(wanted);
    const packets = new EncodedPacketSink(track);
    let asked = 0;
    const sheets = new Set();
    return {
      async next() {
        const frame = (await frames.next()).value;
        const t = wanted[asked];
        asked += 1;
        const shownFrom = frame?.timestamp ?? first;
        if (t - shownFrom > APP.unnoticedGapSeconds) {
          const packet = await packets.getPacket(t, { metadataOnly: true });
          if (packet && packet.timestamp - shownFrom > APP.unnoticedGapSeconds) throw new Error('Part of the clip could not be decoded');
        }
        const canvas = frame?.canvas ?? null;
        if (canvas) sheets.add(canvas);
        return canvas;
      },
      async close() {
        await frames.return();
        input.dispose?.();
        sheets.forEach((canvas) => { canvas.width = 0; canvas.height = 0; });
      },
    };
  } catch (error) {
    input.dispose?.();
    throw error;
  }
}
