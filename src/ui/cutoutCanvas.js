import { eraseArea, solidShare } from '../core/pictureMask.js';
import { pictureFile } from '../media/pictureFile.js';

const WORK_SIDE = 1400;
const MOST_STEPS = 14;

export function createCutoutCanvas(whole, cut) {
  const shrink = Math.min(1, WORK_SIDE / Math.max(whole.naturalWidth, whole.naturalHeight));
  const [width, height] = [Math.max(1, Math.round(whole.naturalWidth * shrink)), Math.max(1, Math.round(whole.naturalHeight * shrink))];
  const sheet = () => Object.assign(document.createElement('canvas'), { width, height });
  const [canvas, picture, left] = [sheet(), sheet(), sheet()];
  const [shown, pictureInk, ink] = [canvas.getContext('2d'), picture.getContext('2d', { willReadFrequently: true }), left.getContext('2d', { willReadFrequently: true })];
  pictureInk.drawImage(whole, 0, 0, width, height);
  if (cut) ink.drawImage(cut, 0, 0, width, height); else ink.fillRect(0, 0, width, height);
  const { data: pixels } = pictureInk.getImageData(0, 0, width, height);
  const steps = [];
  let ghost = false;

  function readMask() {
    const { data } = ink.getImageData(0, 0, width, height);
    const mask = new Uint8ClampedArray(width * height);
    for (let i = 0; i < mask.length; i += 1) mask[i] = data[i * 4 + 3];
    return mask;
  }
  function writeMask(mask) {
    const image = ink.createImageData(width, height);
    for (let i = 0; i < mask.length; i += 1) image.data[i * 4 + 3] = mask[i];
    ink.putImageData(image, 0, 0);
  }
  const start = readMask();
  if (!cut) for (let i = 0; i < start.length; i += 1) start[i] = Math.min(start[i], pixels[i * 4 + 3]);
  writeMask(start);

  function show() {
    shown.globalCompositeOperation = 'copy';
    shown.drawImage(picture, 0, 0);
    shown.globalCompositeOperation = 'destination-in';
    shown.drawImage(left, 0, 0);
    if (ghost) {
      shown.globalCompositeOperation = 'destination-over';
      shown.globalAlpha = 0.3;
      shown.drawImage(picture, 0, 0);
      shown.globalAlpha = 1;
    }
    shown.globalCompositeOperation = 'source-over';
  }
  function remember() {
    steps.push(readMask());
    if (steps.length > MOST_STEPS) steps.shift();
  }
  const at = ({ x, y }) => [x * width, y * height];
  function follow(context, points) {
    context.beginPath();
    points.map(at).forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  }
  show();

  return {
    canvas,
    ratio: width / height,
    get changed() { return steps.length > 0; },
    showGhost(on) { ghost = on; show(); },
    eraseAround(point, reach) {
      const [x, y] = at(point).map(Math.floor);
      if (x < 0 || y < 0 || x >= width || y >= height) return false;
      const mask = readMask();
      const next = eraseArea({ pixels, width, height }, mask, x, y, reach);
      if (!next) return false;
      steps.push(mask);
      if (steps.length > MOST_STEPS) steps.shift();
      writeMask(next);
      show();
      return true;
    },
    useTrace(points, keepInside) {
      remember();
      follow(ink, points);
      ink.closePath();
      ink.globalCompositeOperation = keepInside ? 'destination-in' : 'destination-out';
      ink.fill();
      ink.globalCompositeOperation = 'source-over';
      show();
    },
    drawTrace(points) {
      show();
      const thick = Math.max(width, height) / 220;
      for (const [colour, wide] of [['#17100e', thick * 2.2], ['#e0ac4c', thick]]) {
        follow(shown, points);
        Object.assign(shown, { strokeStyle: colour, lineWidth: wide, lineJoin: 'round', lineCap: 'round' });
        shown.stroke();
      }
    },
    beginBrush: remember,
    brush(from, to, size, bringBack) {
      const thick = Math.max(2, size * width);
      Object.assign(ink, { lineWidth: thick, lineCap: 'round', lineJoin: 'round', globalCompositeOperation: bringBack ? 'source-over' : 'destination-out' });
      follow(ink, [from, to]);
      ink.stroke();
      ink.globalCompositeOperation = 'source-over';
      show();
    },
    undo() { if (steps.length) { writeMask(steps.pop()); show(); } },
    show,
    startAgain() { remember(); ink.globalCompositeOperation = 'copy'; ink.fillRect(0, 0, width, height); ink.globalCompositeOperation = 'source-over'; show(); },
    get empty() { return solidShare(readMask()) < 0.001; },
    async finished(name) {
      const full = Object.assign(document.createElement('canvas'), { width: whole.naturalWidth, height: whole.naturalHeight });
      const context = full.getContext('2d');
      context.drawImage(whole, 0, 0);
      context.globalCompositeOperation = 'destination-in';
      context.imageSmoothingQuality = 'high';
      context.drawImage(left, 0, 0, full.width, full.height);
      return pictureFile(full, name, 'image/png');
    },
  };
}
