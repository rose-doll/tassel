import { EASINGS } from './easings.js';

const curve = (id) => EASINGS.find((easing) => easing.id === id).ease;
const [SOFT, QUICK, SLOW_START] = ['smooth', 'fastStart', 'slowStart'].map(curve);
const at = (seconds, v, ease = SOFT) => ({ at: seconds, v, ease, seconds: true });

export const DANCE_MOVES = [
  { id: 'pulse', label: 'Pulse', tracks: { scale: [at(0, [1], QUICK), at(0.07, [1.16]), at(0.4, [1])] } },
  { id: 'hop', label: 'Hop', tracks: { position: [at(0, [0, 0], QUICK), at(0.14, [0, -0.07], SLOW_START), at(0.32, [0, 0])] } },
  { id: 'nod', label: 'Nod', tracks: { position: [at(0, [0, 0], QUICK), at(0.09, [0, 0.035]), at(0.36, [0, 0])] } },
  { id: 'rock', label: 'Rock', alternate: true, tracks: { rotation: [at(0, [0], QUICK), at(0.12, [8]), at(0.45, [0])] } },
  { id: 'step', label: 'Side step', alternate: true, tracks: {
    position: [at(0, [0, 0], QUICK), at(0.14, [0.07, 0]), at(0.45, [0, 0])], rotation: [at(0, [0], QUICK), at(0.14, [4]), at(0.45, [0])],
  } },
  { id: 'jumpTurn', label: 'Jump turn', alternate: true, tracks: {
    position: [at(0, [0, 0], QUICK), at(0.16, [0, -0.09], SLOW_START), at(0.34, [0, 0])], rotation: [at(0, [0], QUICK), at(0.16, [14]), at(0.34, [0])],
  } },
  { id: 'shiver', label: 'Shake', tracks: {
    position: [at(0, [0, 0]), at(0.04, [0.022, -0.008]), at(0.09, [-0.02, 0.01]), at(0.14, [0.014, 0.006]), at(0.2, [-0.008, -0.004]), at(0.27, [0, 0])],
  } },
  { id: 'spin', label: 'Spin', tracks: { rotation: [at(0, [0], QUICK), at(0.45, [360])] } },
  { id: 'blink', label: 'Blink', tracks: { opacity: [at(0, [1], QUICK), at(0.05, [0.15]), at(0.35, [1])] } },
];

export const DANCE_STRENGTH = { min: 0.2, max: 2.5, start: 1 };

export const BEAT_STEPS = [{ id: 1, label: 'Every beat' }, { id: 2, label: 'Every 2nd' }, { id: 4, label: 'Every 4th' }];

export const REPEATS = [
  { id: 'once', label: 'Once' }, { id: 'loop', label: 'Loop' }, { id: 'swing', label: 'Back and forth' },
  { id: 'beat1', label: 'Each beat', every: 1 }, { id: 'beat2', label: 'Every 2nd beat', every: 2 }, { id: 'beat4', label: 'Every 4th beat', every: 4 },
];
