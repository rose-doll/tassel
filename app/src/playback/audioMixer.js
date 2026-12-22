import { SOUND } from '../config/soundSettings.js';
import { gainAt, holdsWindow, soundPlan, soundWindow } from '../core/soundPlan.js';
import { playbackRateAt, sourceTimeAt } from '../core/timelineMath.js';

const CLICK_GUARD = 0.006;
const CURVE_POINTS_PER_SECOND = 30;

function shapeVolume(gain, planned, from, length, when) {
  const stops = [planned.fadeIn, planned.length - planned.fadeOut].filter((t) => t > from && t < from + length);
  gain.setValueAtTime(0, when);
  gain.linearRampToValueAtTime(gainAt(planned, from), when + CLICK_GUARD);
  stops.forEach((t) => gain.linearRampToValueAtTime(gainAt(planned, t), Math.max(when + CLICK_GUARD, when + t - from)));
  gain.linearRampToValueAtTime(gainAt(planned, from + length - CLICK_GUARD), when + length - CLICK_GUARD);
  gain.linearRampToValueAtTime(0, when + length);
}

function shapeSpeed(rate, item, from, length, when) {
  if (!item.ramp) {
    rate.setValueAtTime(item.speed, when);
    return;
  }
  const count = Math.max(2, Math.ceil(length * CURVE_POINTS_PER_SECOND));
  const curve = Float32Array.from({ length: count }, (_, i) => playbackRateAt(item, from + (length * i) / (count - 1)));
  rate.setValueCurveAtTime(curve, when, length);
}

function createLimiter(context) {
  const limiter = context.createDynamicsCompressor();
  Object.entries({ threshold: -1, knee: 0, ratio: 20, attack: 0.002, release: 0.1 })
    .forEach(([name, value]) => { limiter[name].value = value; });
  limiter.connect(context.destination);
  return limiter;
}

const couldClip = (plan) => plan.reduce((sum, { item }) => sum + item.volume, 0) > 1;

export function preventClipping(mix) {
  const channels = Array.from({ length: mix.numberOfChannels }, (_, i) => mix.getChannelData(i));
  const peak = channels.reduce((top, samples) => samples.reduce((max, value) => Math.max(max, Math.abs(value)), top), 0);
  if (peak <= SOUND.loudest) return mix;
  channels.forEach((samples) => samples.forEach((value, i) => { samples[i] = (value * SOUND.loudest) / peak; }));
  return mix;
}

export function scheduleSounds({ context, project, sounds, fromT, untilT, when }) {
  const plan = soundPlan(project);
  const nodes = [];
  const outlet = couldClip(plan) ? createLimiter(context) : context.destination;
  if (outlet !== context.destination) nodes.push(outlet);
  for (const planned of plan) {
    const { item, start } = planned;
    const { buffer, offset } = sounds.get(item.mediaId)?.find((stretch) => holdsWindow(stretch, soundWindow(item))) ?? {};
    const from = Math.max(0, fromT - start);
    const length = Math.min(planned.length, untilT - start) - from;
    if (!buffer || length <= CLICK_GUARD * 3) continue;
    const at = when + Math.max(0, start - fromT);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    shapeSpeed(source.playbackRate, item, from, length, at);
    shapeVolume(gain.gain, planned, from, length, at);
    source.connect(gain).connect(outlet);
    source.start(at, Math.max(0, sourceTimeAt(item, from) - offset));
    source.stop(at + length);
    nodes.push(source, gain);
  }
  return () => nodes.forEach((node) => {
    node.stop?.();
    node.disconnect();
  });
}
