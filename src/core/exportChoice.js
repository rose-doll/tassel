import { EXPORT } from '../config/appConfig.js';
import { sizeFromShortSide } from './videoShape.js';

const PARTS = { size: EXPORT.sizes, rate: EXPORT.rates, quality: EXPORT.qualities };

export const settledChoice = (choice) => Object.fromEntries(Object.entries(PARTS).map(([part, options]) =>
  [part, options.some(({ id }) => id === choice?.[part]) ? choice[part] : EXPORT.recommended[part]]));

export const isRecommended = (choice) => Object.keys(PARTS).every((part) => choice[part] === EXPORT.recommended[part]);

export function videoSettings(choice, aspect) {
  const { width, height } = sizeFromShortSide(aspect, choice.size);
  const { bitsPerPixel } = EXPORT.qualities.find(({ id }) => id === choice.quality);
  const bitrate = width * height * 30 * (choice.rate / 30) ** 0.6 * bitsPerPixel;
  return { width, height, fps: choice.rate, bitrate: Math.round(Math.min(bitrate, EXPORT.mostBits)) };
}

export const megabytesOf = ({ bitrate }, seconds, soundBitrate) => ((bitrate + soundBitrate) * seconds) / 8e6;
