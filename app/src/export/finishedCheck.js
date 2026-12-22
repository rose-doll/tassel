import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { APP } from '../config/appConfig.js';

const isShort = (found, wanted) => wanted - found > APP.unnoticedGapSeconds;

export async function checkFinished(blob, { frameCount, fps, soundSeconds }) {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    const [picture, sound] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
    const frames = picture ? (await picture.computePacketStats()).packetCount : 0;
    if (!frames || isShort(frames / fps, frameCount / fps)) throw new Error('Part of the picture is missing');
    if (soundSeconds && (!sound || isShort(await sound.computeDuration(), soundSeconds))) throw new Error('Part of the sound is missing');
  } catch (cause) {
    throw new Error('The finished video was not complete, so it was not kept. Export it again.', { cause });
  } finally {
    input.dispose?.();
  }
}
