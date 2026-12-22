const bell = (at, hz, gain, length = 0.5) => [
  { at, hz, length, gain },
  { at, hz: hz * 2.76, length: length * 0.45, gain: gain * 0.28 },
  { at, hz: hz * 5.4, length: length * 0.2, gain: gain * 0.1 },
];

export const UI_SOUND_LEVEL = 0.5;

export const UI_SOUNDS = {
  tap: { tones: [{ at: 0, hz: 540, to: 390, length: 0.055, gain: 0.3 }], rustles: [{ at: 0, hz: 2400, length: 0.012, gain: 0.12 }] },
  choose: { tones: [{ at: 0, hz: 880, to: 840, length: 0.07, gain: 0.16 }, { at: 0, hz: 1320, length: 0.05, gain: 0.07 }], rustles: [{ at: 0, hz: 3600, length: 0.008, gain: 0.07 }] },
  open: { tones: [{ at: 0, hz: 392, length: 0.09, gain: 0.18 }, { at: 0.045, hz: 587, length: 0.13, gain: 0.15 }] },
  close: { tones: [{ at: 0, hz: 587, length: 0.07, gain: 0.14 }, { at: 0.04, hz: 392, length: 0.11, gain: 0.17 }] },
  on: { tones: [{ at: 0, hz: 523, length: 0.06, gain: 0.17 }, { at: 0.05, hz: 784, length: 0.12, gain: 0.15 }] },
  off: { tones: [{ at: 0, hz: 659, length: 0.06, gain: 0.15 }, { at: 0.05, hz: 440, length: 0.1, gain: 0.16 }] },
  cut: { tones: [{ at: 0.03, hz: 320, to: 210, length: 0.05, gain: 0.22 }], rustles: [{ at: 0, hz: 5200, length: 0.028, gain: 0.26 }, { at: 0.032, hz: 3400, length: 0.02, gain: 0.2 }] },
  remove: { tones: [{ at: 0, hz: 360, to: 170, length: 0.14, gain: 0.26 }] },
  key: { tones: bell(0, 1175, 0.17, 0.34) },
  snap: { tones: [{ at: 0, hz: 1500, to: 1200, length: 0.018, gain: 0.16 }] },
  tick: { tones: [{ at: 0, hz: 1050, to: 900, length: 0.012, gain: 0.08 }] },
  problem: { tones: [{ at: 0, hz: 233, length: 0.12, gain: 0.24 }, { at: 0.11, hz: 196, length: 0.18, gain: 0.24 }] },
  done: { tones: [...bell(0, 587, 0.17, 0.7), ...bell(0.11, 880, 0.15, 0.8), ...bell(0.22, 1175, 0.15, 1.1)] },
};

export const TAP_RULES = [
  { match: '.main-button, .save-button, .shape, .cover', sound: 'open' },
  { match: '.key-button, .key-mark, .cut', sound: 'key' },
  { match: '.chip, .tile, .bar', sound: 'choose' },
  { match: 'button, a', sound: 'tap' },
];
