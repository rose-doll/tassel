const CLEAR_OF_MIDDLE = 44;
const TOO_NEAR = 40;
const LEAST_REACH = 36;
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function gripSpot({ middle, joint = middle, width, height, turn, keep, held = null }) {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const spots = (held ? [held] : CORNERS).map((corner) => {
    const [across, down] = corner;
    const [x, y] = [(across * width) / 2, (down * height) / 2];
    const grow = Math.max(1, CLEAR_OF_MIDDLE / Math.max(Math.hypot(x, y), 1e-3));
    return { corner, ...keep({ x: middle.x + (x * cos - y * sin) * grow, y: middle.y + (x * sin + y * cos) * grow }) };
  });
  const outwards = (spot) => (spot.x - middle.x) * (spot.x - joint.x) + (spot.y - middle.y) * (spot.y - joint.y);
  const room = (spot) => Math.min(distance(spot, middle), distance(spot, joint));
  return spots.find((spot) => room(spot) >= TOO_NEAR && outwards(spot) > 0)
    ?? spots.reduce((best, spot) => (room(spot) > room(best) ? spot : best));
}

export const isForGrip = (touch, spot, middle) => distance(touch, spot) < distance(touch, middle);

export function sizeAndTurn(before, after) {
  const steady = before.size >= LEAST_REACH;
  return {
    grow: Math.max(0, 1 + (after.size - before.size) / Math.max(before.size, LEAST_REACH)),
    turn: steady ? ((after.angle - before.angle + 540) % 360) - 180 : 0,
  };
}

const MEANT = { grow: 0.02, turn: 3 };
export const isMeant = ({ grow, turn }) => ({ scale: Math.abs(grow - 1) > MEANT.grow, rotation: Math.abs(turn) > MEANT.turn });
