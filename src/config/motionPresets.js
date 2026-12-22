import { EASINGS } from './easings.js';

const curve = (id) => EASINGS.find((easing) => easing.id === id).ease;
const [SOFT, FAST_IN, LINEAR, POP, SLOW_START] = ['smooth', 'fastStart', 'linear', 'overshoot', 'slowStart'].map(curve);
const key = (at, v, ease = SOFT) => ({ at, v, ease });
const sec = (at, v, ease = SOFT) => ({ at, v, ease, seconds: true });

export const MOTION_PRESETS = [
  { id: 'slowZoom', label: 'Slow zoom', tracks: { scale: [key(0, [1], LINEAR), key(1, [1.25])] } },
  { id: 'punch', label: 'Punch in', tracks: { scale: [sec(0, [1.45], FAST_IN), sec(0.4, [1])] } },
  { id: 'popIn', label: 'Pop in', tracks: { scale: [sec(0, [0.01], POP), sec(0.45, [1])] } },
  { id: 'slideLeft', label: 'Slide in left', tracks: { position: [sec(0, [-1.1, 0], FAST_IN), sec(0.5, [0, 0])] } },
  { id: 'slideRight', label: 'Slide in right', tracks: { position: [sec(0, [1.1, 0], FAST_IN), sec(0.5, [0, 0])] } },
  { id: 'riseUp', label: 'Rise up', tracks: {
    position: [sec(0, [0, 0.25], FAST_IN), sec(0.55, [0, 0])],
    opacity: [sec(0, [0], SOFT), sec(0.35, [1])],
  } },
  { id: 'spinIn', label: 'Spin in', tracks: {
    rotation: [sec(0, [-200], FAST_IN), sec(0.6, [0])],
    scale: [sec(0, [0.4], FAST_IN), sec(0.6, [1])],
  } },
  { id: 'sway', label: 'Sway', tracks: {
    rotation: [key(0, [-5]), key(0.25, [5]), key(0.5, [-5]), key(0.75, [5]), key(1, [-5])],
  } },
  { id: 'float', label: 'Float', tracks: {
    position: [key(0, [0, 0.02]), key(0.25, [0, -0.02]), key(0.5, [0, 0.02]), key(0.75, [0, -0.02]), key(1, [0, 0.02])],
  } },
  { id: 'heartbeat', label: 'Heartbeat', tracks: {
    scale: [sec(0, [1]), sec(0.12, [1.18]), sec(0.26, [1]), sec(0.38, [1.12]), sec(0.6, [1])],
  } },
  { id: 'fadeInOut', label: 'Fade in and out', tracks: {
    opacity: [sec(0, [0]), sec(0.4, [1]), sec(-0.4, [1]), sec(-0.001, [0])],
  } },
  { id: 'zoomAway', label: 'Zoom away', tracks: {
    scale: [sec(-0.45, [1], SLOW_START), sec(-0.001, [3.2])],
    opacity: [sec(-0.2, [1]), sec(-0.001, [0])],
  } },
];
