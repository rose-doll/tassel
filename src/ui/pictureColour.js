import { pictureIdAt } from '../core/flipbook.js';
import { poseInProject } from '../core/itemMotion.js';
import { frameToPicture, WHOLE } from '../core/layerTransform.js';
import { stillAt } from '../render/itemStills.js';

const hex = (n) => n.toString(16).padStart(2, '0');

async function pictureOf({ media, store }, item, localT) {
  const still = item.kind === 'image' && media.pictureOf(pictureIdAt(item, localT));
  if (still) return { image: still, left: 0, width: still.naturalWidth };
  const { url, count, index } = stillAt({ media, project: store.project }, item, localT);
  const image = new Image();
  image.src = url;
  await image.decode();
  const width = image.naturalWidth / count;
  return { image, left: index * width, width };
}

export async function colourAt(app, item, localT, { x, y }) {
  const box = app.player.boxOf(item);
  if (!box) return null;
  const [across, down] = frameToPicture(poseInProject(app.store.project, item, localT, app.player.time), box, app.player.frame, item.pivot, x, y);
  if (across < 0 || across > 1 || down < 0 || down > 1) return null;
  const { image, left, width } = await pictureOf(app, item, localT);
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  const [cropLeft, cropTop, cropWidth, cropHeight] = item.crop ?? WHOLE;
  const [u, v] = [cropLeft + (item.flipped ? 1 - across : across) * cropWidth, cropTop + down * cropHeight];
  context.drawImage(image, Math.floor(left + u * (width - 1)), Math.floor(v * (image.naturalHeight - 1)), 1, 1, 0, 0, 1, 1);
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
  return a ? `#${hex(r)}${hex(g)}${hex(b)}` : null;
}
