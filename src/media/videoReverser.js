import { CanvasSink, CanvasSource, Mp4OutputFormat, Output, StreamTarget } from 'mediabunny';
import { createBlobCollector } from './blobCollector.js';
import { openFootage } from './footageTrack.js';

const HELD_FRAMES = 10;
const MOST_LONG_SIDE = 1920;
const BITS_PER_PIXEL = 0.2;
const BITS = { least: 5_000_000, most: 45_000_000 };
const EDGE = 1e-4;
const even = (n) => Math.max(2, Math.round(n / 2) * 2);

export async function reverseVideo(blob, { from, to }, { onProgress = () => {}, signal } = {}) {
  const { input, track } = await openFootage(blob);
  let output = null;
  let finished = false;
  try {
    const { averagePacketRate } = await track.computePacketStats(90);
    const [wide, tall] = [await track.getDisplayWidth(), await track.getDisplayHeight()];
    const shrink = Math.min(1, MOST_LONG_SIDE / Math.max(wide, tall));
    const [width, height] = [even(wide * shrink), even(tall * shrink)];
    const sheet = () => Object.assign(document.createElement('canvas'), { width, height });
    const canvas = sheet();
    const context = canvas.getContext('2d');
    const fps = Math.min(Math.max(averagePacketRate || 30, 5), 120);
    const collector = createBlobCollector('video/mp4');
    output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(collector.writable, collector.options) });
    const bitrate = Math.min(Math.max(width * height * Math.min(fps, 60) * BITS_PER_PIXEL, BITS.least), BITS.most);
    const video = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 0.5 });
    output.addVideoTrack(video);
    await output.start();
    const sink = new CanvasSink(track, { width, height, fit: 'fill', poolSize: 1 });
    const sheets = [];
    const step = HELD_FRAMES / fps;
    for (let end = to; end > from + EDGE; end -= step) {
      signal?.throwIfAborted();
      const start = Math.max(from, end - step);
      const held = [];
      for await (const frame of sink.canvases(start, end)) {
        if (start !== from && frame.timestamp < start - EDGE) continue;
        const page = (sheets[held.length] ??= sheet());
        page.getContext('2d').drawImage(frame.canvas, 0, 0);
        held.push({ canvas: page, timestamp: frame.timestamp, duration: frame.duration });
      }
      for (const { canvas: picture, timestamp, duration } of held.reverse()) {
        const [begins, ends] = [Math.max(timestamp, from), Math.min(timestamp + (duration || 1 / fps), to)];
        if (ends - begins < EDGE) continue;
        context.drawImage(picture, 0, 0);
        await video.add(to - ends, ends - begins);
      }
      onProgress(Math.min(1, (to - start) / (to - from)));
    }
    await output.finalize();
    finished = true;
    return collector.result();
  } finally {
    if (!finished) await output?.cancel().catch(() => {});
    input.dispose?.();
  }
}
