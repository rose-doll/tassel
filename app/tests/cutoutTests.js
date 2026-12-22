import { test, same } from './testRunner.js';
import { createCutoutCanvas } from '../src/ui/cutoutCanvas.js';

async function loaded(blob) {
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  await image.decode();
  URL.revokeObjectURL(image.src);
  return image;
}
async function redSquare() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 });
  const ink = canvas.getContext('2d');
  ink.fillStyle = '#ff0000';
  ink.fillRect(0, 0, 60, 40);
  return loaded(await new Promise((resolve) => { canvas.toBlob(resolve); }));
}
async function clearnessAt(blob, points) {
  const image = await loaded(blob);
  const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
  const ink = canvas.getContext('2d');
  ink.drawImage(image, 0, 0);
  return points.map(([x, y]) => ink.getImageData(x, y, 1, 1).data[3]);
}

test('a cutout made by hand is finished as a picture with the rubbed out part gone', async () => {
  const work = createCutoutCanvas(await redSquare(), null);
  work.beginBrush();
  work.brush({ x: 0.1, y: 0.5 }, { x: 0.2, y: 0.5 }, 0.2, false);
  const made = await work.finished('Red square');
  same([made.type, await clearnessAt(made, [[9, 20], [50, 20]])], ['image/png', [0, 255]]);
});
