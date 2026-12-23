import { stretchSpans } from './effectSpans.js';
import { longestRest, mapValues, settledValue } from './keyframes.js';
import { newId } from './projectModel.js';
import { findItem, startOf } from './timelineMath.js';

export function shareEffects(project, id, types, place = (effects, shared) => [...effects.filter(({ type }) => !types.has(type)), ...shared]) {
  const { item } = findItem(project, id);
  const shared = item.effects.filter((effect) => types.has(effect.type));
  return {
    ...project,
    clips: project.clips.map((clip) => (clip.id === id ? clip : {
      ...clip, effects: place(clip.effects, stretchSpans({ effects: shared }, clip.duration / item.duration).effects.map((effect) => ({ ...effect, id: newId() }))),
    })),
  };
}

export function wearLook(effects, worn, { replaced, cutouts }) {
  const isCutout = ({ type }) => cutouts.has(type);
  const kept = effects.filter((effect) => isCutout(effect) || !replaced(effect));
  return [...kept, ...worn.filter((effect) => !isCutout(effect) || !kept.some(isCutout))];
}

export function shareTextStyle(project, id) {
  const { style, letterMotion, letterExit } = findItem(project, id).item;
  return { ...project, layers: project.layers.map((layer) => (layer.kind === 'text' ? { ...layer, style, letterMotion, letterExit } : layer)) };
}

export function shareTextDance(project, id) {
  const { dance } = findItem(project, id).item;
  return { ...project, layers: project.layers.map((layer) => (layer.kind === 'text' ? { ...layer, dance } : layer)) };
}

const TINY = 0.3;
function placeOf(item, t) {
  const at = { position: settledValue(item, 'position', t), scale: settledValue(item, 'scale', t) };
  const rest = { position: longestRest(item, 'position') ?? at.position, scale: longestRest(item, 'scale') ?? at.scale };
  const biggest = Math.max(item.pose.scale[0], ...(item.keys.scale ?? []).map((key) => key.v[0]));
  return {
    position: at.position.some((n) => Math.abs(n) > 0.5) ? rest.position : at.position,
    scale: at.scale[0] < biggest * TINY ? [Math.max(rest.scale[0], biggest * TINY)] : at.scale,
  };
}

export function shareTextPlace(project, id, t) {
  const { item } = findItem(project, id);
  const { position, scale } = placeOf(item, t);
  const placed = (layer) => {
    const [dx, dy] = position.map((v, i) => v - settledValue(layer, 'position', layer.duration)[i]);
    const grow = scale[0] / settledValue(layer, 'scale', layer.duration)[0];
    return mapValues(mapValues(layer, 'position', ([x, y]) => [x + dx, y + dy]), 'scale', ([size]) => [size * grow]);
  };
  return { ...project, layers: project.layers.map((layer) => (layer.kind === 'text' && layer.id !== id ? placed(layer) : layer)) };
}

export function detachSound(project, id) {
  const { item, lane } = findItem(project, id);
  const sound = {
    id: newId(), kind: 'song', mediaId: item.mediaId, start: startOf(project, id), duration: item.duration,
    trimStart: item.trimStart, speed: item.speed, ramp: item.ramp, volume: item.volume, muted: false,
    fadeIn: item.fadeIn, fadeOut: item.fadeOut, followed: false,
  };
  return {
    soundId: sound.id,
    project: {
      ...project, songs: [...project.songs, sound],
      [lane]: project[lane].map((other) => (other.id === id ? { ...other, muted: true } : other)),
    },
  };
}
