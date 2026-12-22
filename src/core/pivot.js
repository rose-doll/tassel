import { mapValues, poseAt } from './keyframes.js';
import { pictureToFrame } from './layerTransform.js';

const REACH = { min: -0.25, max: 1.25 };
const within = (n) => Math.min(Math.max(n, REACH.min), REACH.max);

export function movePivot(item, t, pivot, box, frame, pose = poseAt(item, t)) {
  const wanted = pivot.map(within);
  const target = pictureToFrame(pose, box, frame, item.pivot, wanted);
  const shift = [target.x / frame.width - 0.5 - pose.position[0], target.y / frame.height - 0.5 - pose.position[1]];
  return { ...mapValues(item, 'position', (v) => [v[0] + shift[0], v[1] + shift[1]]), pivot: wanted };
}

export const flipItem = (item, t, box, frame, pose) => ({
  ...movePivot(item, t, [1 - item.pivot[0], item.pivot[1]], box, frame, pose), flipped: !item.flipped,
});
