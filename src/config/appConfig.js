export const APP = {
  name: 'Tassel',
  previewFrameSeconds: 1 / 30,
  maxHistory: 80,
  maxImageSide: 3072,
  maxPageSide: 2048,
  previewLongSide: 960,
  thumbsPerVideo: 14,
  thumbHeight: 96,
  peaksPerSecond: 20,
  minItemSeconds: 1 / 30,
  defaultStillSeconds: 3,
  freezeSeconds: 1,
  defaultTransitionSeconds: 0.5,
  snapPixels: 9,
  tapDelaySeconds: 0.08,
  beatPulseSeconds: 0.35,
  steadyBeatSeconds: 0.5,
  maxVideoPlayers: 5,
  keptPictures: 6,
  keptTexts: 16,
};

export const BACKUP = { remindAfterDays: 7 };

export const ASPECTS = [
  { id: '9:16', label: 'TikTok', ratio: 9 / 16 },
  { id: '4:5', label: 'Post', ratio: 4 / 5 },
  { id: '1:1', label: 'Square', ratio: 1 },
  { id: '16:9', label: 'YouTube', ratio: 16 / 9 },
];

export const EXPORT = {
  postingTo: 'TikTok',
  recommended: { size: 1080, rate: 30, quality: 'high' },
  sizes: [{ id: 720, label: '720p' }, { id: 1080, label: '1080p' }, { id: 1440, label: '2K' }, { id: 2160, label: '4K' }],
  rates: [{ id: 24, label: '24' }, { id: 30, label: '30' }, { id: 60, label: '60' }],
  qualities: [
    { id: 'small', label: 'Small file', bitsPerPixel: 0.07 },
    { id: 'medium', label: 'Good', bitsPerPixel: 0.11 },
    { id: 'high', label: 'Best', bitsPerPixel: 0.16 },
  ],
  mostBits: 60_000_000,
  notes: {
    bigger: 'Sharper on a big screen. It takes longer and makes a bigger file.',
    smoother: 'Extra smooth for fast moves. It takes about twice as long.',
    other: 'A smaller file that exports faster.',
  },
};

export const TIMELINE_ZOOM = { min: 14, max: 260, start: 60 };
