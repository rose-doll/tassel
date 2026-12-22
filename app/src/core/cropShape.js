const LEAST = 0.08;
const clamp = (n, low, high) => Math.min(Math.max(n, low), high);

export function cropToRatio(ratio, pictureRatio) {
  const [width, height] = ratio > pictureRatio ? [1, pictureRatio / ratio] : [ratio / pictureRatio, 1];
  return [(1 - width) / 2, (1 - height) / 2, width, height];
}

export const slideCrop = ([left, top, width, height], dx, dy) => [clamp(left + dx, 0, 1 - width), clamp(top + dy, 0, 1 - height), width, height];

export function dragCorner([left, top, width, height], corner, dx, dy, lock = null) {
  const [west, north] = [corner.includes('w'), corner.includes('n')];
  const [right, bottom] = [left + width, top + height];
  const [roomX, roomY] = [west ? right : 1 - left, north ? bottom : 1 - top];
  let across = clamp(width + (west ? -dx : dx), LEAST, roomX);
  let down = clamp(height + (north ? -dy : dy), LEAST, roomY);
  if (lock) {
    across = Math.min(Math.max(across, down * lock, LEAST, LEAST * lock), roomX, roomY * lock);
    down = across / lock;
  }
  return [west ? right - across : left, north ? bottom - down : top, across, down];
}

export const tidyCrop = (crop) => (crop.every((n, i) => Math.abs(n - (i < 2 ? 0 : 1)) < 0.004) ? null : crop);
