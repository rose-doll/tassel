export const TEXT_COLORS = ['#fbf3e6', '#17100e', '#c8323c', '#7d1a22', '#2f6b55', '#a9d3bd', '#e0ac4c', '#8a5a3b', '#f3a7b0', '#9cc3e6'];

export const TEXT_DECORATIONS = [
  { id: 'plain', label: 'Plain' },
  { id: 'outline', label: 'Outline' },
  { id: 'shadow', label: 'Shadow' },
  { id: 'glow', label: 'Glow' },
];

export const DEFAULT_TEXT_STYLE = { font: 'elegant', color: '#fbf3e6', accent: '#7d1a22', size: 0.13, decoration: 'shadow' };

export const LETTER_MOTIONS = [
  { id: 'none', label: 'Still' },
  { id: 'type', label: 'Typing', stagger: 0.06, length: 0.01, from: { alpha: 0 } },
  { id: 'rise', label: 'Rise', stagger: 0.04, length: 0.4, from: { y: 0.8, alpha: 0 } },
  { id: 'drop', label: 'Drop', stagger: 0.04, length: 0.55, ease: 'bounce', from: { y: -0.75, alpha: 0 } },
  { id: 'pop', label: 'Pop', stagger: 0.05, length: 0.5, ease: 'elastic', from: { scale: 0.05, alpha: 0 } },
  { id: 'twirl', label: 'Twirl', stagger: 0.05, length: 0.5, from: { rotation: -120, scale: 0.3, alpha: 0 } },
  { id: 'wave', label: 'Wave', loop: { y: 0.14, speed: 6, spread: 0.7 } },
  { id: 'jitter', label: 'Jitter', loop: { y: 0.05, rotation: 5, speed: 26, spread: 2.4 } },
];

export const LETTER_EXITS = [
  { id: 'none', label: 'Stay' },
  { id: 'type', label: 'Untype', stagger: 0.05, length: 0.01, backwards: true, to: { alpha: 0 } },
  { id: 'fade', label: 'Fade', stagger: 0.03, length: 0.35, to: { alpha: 0 } },
  { id: 'rise', label: 'Float up', stagger: 0.04, length: 0.4, to: { y: -0.8, alpha: 0 } },
  { id: 'drop', label: 'Fall', stagger: 0.05, length: 0.45, to: { y: 0.8, rotation: 25, alpha: 0 } },
  { id: 'pop', label: 'Shrink', stagger: 0.04, length: 0.3, to: { scale: 0.05, alpha: 0 } },
  { id: 'twirl', label: 'Spin away', stagger: 0.05, length: 0.4, to: { rotation: 120, scale: 0.3, alpha: 0 } },
];
