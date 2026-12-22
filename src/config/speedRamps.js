export const SPEED_RAMPS = [
  { id: 'none', label: 'Steady', points: null },
  { id: 'fastSlow', label: 'Fast then slow', points: [[0, 3.2], [0.3, 2.6], [0.5, 0.35], [1, 0.35]] },
  { id: 'slowFast', label: 'Slow then fast', points: [[0, 0.35], [0.5, 0.35], [0.7, 2.6], [1, 3.2]] },
  { id: 'hero', label: 'Slow middle', points: [[0, 3], [0.25, 2.4], [0.4, 0.3], [0.65, 0.3], [0.8, 2.4], [1, 3]] },
  { id: 'bullet', label: 'Fast middle', points: [[0, 0.5], [0.35, 0.5], [0.5, 3.4], [0.65, 0.5], [1, 0.5]] },
  { id: 'pulse', label: 'Double hit', points: [[0, 2.8], [0.2, 0.35], [0.45, 0.35], [0.5, 2.8], [0.7, 0.35], [1, 0.35]] },
];
