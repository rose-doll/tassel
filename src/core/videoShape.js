import { ASPECTS } from '../config/appConfig.js';
import { frameSize } from './layerTransform.js';

export const aspectRatio = (id) => (ASPECTS.find((aspect) => aspect.id === id) ?? ASPECTS[0]).ratio;

export const sizeFromLongSide = (aspect, longSide) => frameSize(aspectRatio(aspect), longSide);

export function sizeFromShortSide(aspect, shortSide) {
  const ratio = aspectRatio(aspect);
  return frameSize(ratio, shortSide * Math.max(ratio, 1 / ratio));
}
