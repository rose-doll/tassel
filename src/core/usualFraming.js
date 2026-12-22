import { APP } from '../config/appConfig.js';
import { WHOLE } from './layerTransform.js';

export function usualFraming(media, frameRatio, { crop = null, seeThrough = Boolean(media.seeThrough) } = {}) {
  const [, , across, down] = crop ?? WHOLE;
  const ratio = (media.width * across) / (media.height * down);
  const hidden = 1 - Math.min(ratio / frameRatio, frameRatio / ratio);
  return hidden <= APP.sameShapeWithin ? { framing: 'fill', mirrorEdges: !seeThrough } : { framing: 'fit', mirrorEdges: false };
}
