import { APP } from '../config/appConfig.js';
import { openFrames } from './footageTrack.js';

const DARK = 12;
const SMALL = 28;

function emptyStrip({ width, height, duration }) {
  const count = Math.min(APP.thumbsPerVideo, Math.max(1, Math.ceil(duration)));
  const canvas = document.createElement('canvas');
  const wide = Math.round((width / height) * APP.thumbHeight);
  canvas.width = wide * count;
  canvas.height = APP.thumbHeight;
  return { canvas, wide, count, times: Array.from({ length: count }, (_, i) => Math.max(0.001, ((i + 0.5) / count) * duration)) };
}

function isBlank(picture) {
  const small = document.createElement('canvas');
  small.width = SMALL;
  small.height = 4;
  const context = small.getContext('2d');
  context.drawImage(picture, 0, 0, small.width, small.height);
  return !context.getImageData(0, 0, small.width, small.height).data.some((value, i) => i % 4 !== 3 && value > DARK);
}

const finished = ({ canvas, count }) => ({ url: canvas.toDataURL('image/jpeg', 0.7), count });

export const plainStrip = (details) => finished(emptyStrip(details));

export async function stripFromPlayer(video, seekTo) {
  const strip = emptyStrip({ width: video.videoWidth, height: video.videoHeight, duration: video.duration });
  const context = strip.canvas.getContext('2d');
  for (const [i, t] of strip.times.entries()) {
    await seekTo(t);
    context.drawImage(video, i * strip.wide, 0, strip.wide, APP.thumbHeight);
  }
  return isBlank(strip.canvas) ? null : finished(strip);
}

export async function stripFromFootage(blob, details) {
  const strip = emptyStrip(details);
  const context = strip.canvas.getContext('2d');
  const frames = await openFrames(blob, strip.times, details, Math.max(strip.wide, APP.thumbHeight));
  try {
    for (let i = 0; i < strip.count; i += 1) {
      const picture = await frames.next();
      if (picture) context.drawImage(picture, i * strip.wide, 0, strip.wide, APP.thumbHeight);
    }
  } finally {
    await frames.close();
  }
  return finished(strip);
}

export async function isBlankStrip({ url }) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return isBlank(image);
}
