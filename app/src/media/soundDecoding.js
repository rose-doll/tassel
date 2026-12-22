import { APP } from '../config/appConfig.js';
import { SOUND } from '../config/soundSettings.js';

export const decodeSound = async (blob) =>
  new OfflineAudioContext(SOUND.channels, 1, SOUND.rate).decodeAudioData(await blob.arrayBuffer());

export const endsEarly = (decodedSeconds, wantedSeconds) => wantedSeconds - decodedSeconds > APP.unnoticedGapSeconds;

export function cropSound(buffer, from, to) {
  const first = Math.max(0, Math.floor(from * buffer.sampleRate));
  const last = Math.min(buffer.length, Math.ceil(to * buffer.sampleRate));
  if (first === 0 && last === buffer.length) return buffer;
  const part = new AudioBuffer({ numberOfChannels: buffer.numberOfChannels, length: Math.max(1, last - first), sampleRate: buffer.sampleRate });
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    part.copyToChannel(buffer.getChannelData(channel).subarray(first, last), channel);
  }
  return part;
}
