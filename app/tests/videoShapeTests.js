import { test, near, same } from './testRunner.js';
import { ASPECTS } from '../src/config/appConfig.js';
import { sizeFromShortSide } from '../src/core/videoShape.js';

test('every video size has the shape in its name and even sides', () => ASPECTS.forEach(({ id }) => [720, 1080, 1440, 2160].forEach((side) => {
  const [across, down] = id.split(':').map(Number);
  const { width, height } = sizeFromShortSide(id, side);
  near(width / height, across / down, 0.01);
  same([Math.min(width, height), width % 2, height % 2], [side, 0, 0]);
})));
