const RAD = Math.PI / 180;

export const WHOLE = [0, 0, 1, 1];

export function baseSize(item, picture, frame) {
  const [, , across, down] = item.crop ?? WHOLE;
  const source = { width: picture.width * across, height: picture.height * down };
  if (item.framing === 'natural') return source;
  const ratios = [frame.width / source.width, frame.height / source.height];
  const scale = item.framing === 'fill' ? Math.max(...ratios) : Math.min(...ratios);
  return { width: source.width * scale, height: source.height * scale };
}

const MIDDLE = [0.5, 0.5];

export function inverseMatrix(pose, size, frame, { pivot = MIDDLE, flipped = false } = {}) {
  const scale = Math.max(Math.abs(pose.scale[0]), 1e-4);
  const angle = pose.rotation[0] * RAD;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const px = frame.width * (0.5 + pose.position[0]);
  const py = frame.height * (0.5 + pose.position[1]);
  const [w, h] = [size.width * scale, size.height * scale];
  const across = [cos / w, sin / w, pivot[0] - (cos * px + sin * py) / w];
  const [ux, uy, u0] = flipped ? [-across[0], -across[1], 1 - across[2]] : across;
  return new Float32Array([ux, -sin / h, 0, uy, cos / h, 0, u0, pivot[1] - (-sin * px + cos * py) / h, 1]);
}

export function pictureToFrame(pose, size, frame, pivot, [u, v]) {
  const angle = pose.rotation[0] * RAD;
  const x = (u - pivot[0]) * size.width * pose.scale[0];
  const y = (v - pivot[1]) * size.height * pose.scale[0];
  return {
    x: frame.width * (0.5 + pose.position[0]) + x * Math.cos(angle) - y * Math.sin(angle),
    y: frame.height * (0.5 + pose.position[1]) + x * Math.sin(angle) + y * Math.cos(angle),
  };
}

export function frameToPicture(pose, size, frame, pivot, x, y) {
  const m = inverseMatrix(pose, size, frame, { pivot });
  const [px, py] = [x * frame.width, y * frame.height];
  return [m[0] * px + m[3] * py + m[6], m[1] * px + m[4] * py + m[7]];
}

export const containsPoint = (pose, size, frame, x, y, pivot = MIDDLE) =>
  frameToPicture(pose, size, frame, pivot, x, y).every((n) => n >= 0 && n <= 1);

export const frameSize = (ratio, longSide) => {
  const even = (n) => Math.round(n / 2) * 2;
  return ratio >= 1
    ? { width: even(longSide), height: even(longSide / ratio) }
    : { width: even(longSide * ratio), height: even(longSide) };
};
