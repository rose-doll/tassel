export const DEFAULT_EASE = { kind: 'bezier', p: [0.33, 0, 0.2, 1] };

export const EASINGS = [
  { id: 'smooth', label: 'Smooth', ease: DEFAULT_EASE },
  { id: 'linear', label: 'Steady', ease: { kind: 'bezier', p: [0, 0, 1, 1] } },
  { id: 'fastStart', label: 'Fast start', ease: { kind: 'bezier', p: [0.05, 0.85, 0.2, 1] } },
  { id: 'slowStart', label: 'Slow start', ease: { kind: 'bezier', p: [0.75, 0, 0.95, 0.2] } },
  { id: 'sharp', label: 'Snappy', ease: { kind: 'bezier', p: [0.9, 0, 0.1, 1] } },
  { id: 'overshoot', label: 'Overshoot', ease: { kind: 'bezier', p: [0.3, 1.6, 0.5, 1] } },
  { id: 'bounce', label: 'Bounce', ease: { kind: 'bounce' } },
  { id: 'elastic', label: 'Springy', ease: { kind: 'elastic' } },
  { id: 'hold', label: 'Jump', ease: { kind: 'hold' } },
];
