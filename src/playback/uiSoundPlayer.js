import { UI_SOUNDS, UI_SOUND_LEVEL } from '../config/uiSounds.js';
import { audioContext } from './audioContext.js';

const ATTACK = 0.002;
const SILENT = 0.0001;
const SHORTEST_GAP_MS = 24;
const NOISE_SECONDS = 0.25;

function shape(gain, { gain: level, length }, when) {
  gain.setValueAtTime(SILENT, when);
  gain.exponentialRampToValueAtTime(level * UI_SOUND_LEVEL, when + ATTACK);
  gain.exponentialRampToValueAtTime(SILENT, when + ATTACK + length);
}

function start(context, source, part, when, ...chain) {
  const volume = context.createGain();
  shape(volume.gain, part, when);
  [source, ...chain, volume, context.destination].reduce((from, to) => from.connect(to));
  source.start(when);
  source.stop(when + ATTACK + part.length + 0.01);
  source.addEventListener('ended', () => volume.disconnect(), { once: true });
}

export function createUiSoundPlayer(preferences) {
  let noise = null;
  let last = 0;

  function noiseBuffer(context) {
    if (noise) return noise;
    noise = context.createBuffer(1, Math.ceil(NOISE_SECONDS * context.sampleRate), context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    return noise;
  }

  function sound(context, { tones = [], rustles = [] }) {
    const now = context.currentTime + 0.003;
    tones.forEach((tone) => {
      const source = context.createOscillator();
      source.type = tone.wave ?? 'sine';
      source.frequency.setValueAtTime(tone.hz, now + tone.at);
      if (tone.to) source.frequency.exponentialRampToValueAtTime(tone.to, now + tone.at + tone.length);
      start(context, source, tone, now + tone.at);
    });
    rustles.forEach((rustle) => {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer(context);
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = rustle.hz;
      start(context, source, rustle, now + rustle.at, filter);
    });
  }

  const player = {
    async play(name) {
      const recipe = UI_SOUNDS[name];
      const now = performance.now();
      if (!recipe || !preferences.values.tapSounds || document.hidden || now - last < SHORTEST_GAP_MS) return;
      last = now;
      try {
        const context = audioContext();
        if (context.state !== 'running') await context.resume();
        sound(context, recipe);
      } catch (error) {
        console.warn('Tap sound could not play', error);
      }
    },
  };
  let wanted = preferences.values.tapSounds;
  preferences.subscribe(({ tapSounds }) => {
    if (tapSounds && !wanted) player.play('on');
    wanted = tapSounds;
  });
  return player;
}
