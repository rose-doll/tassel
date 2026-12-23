import { TILE_SIDE as SIDE } from '../../render/galleryRenderer.js';
import { loadFont } from '../../render/fontLoading.js';
import { createTextRaster } from '../../render/textRaster.js';
import { sourceTimeAt } from '../../core/timelineMath.js';
import { pictureIdAt } from '../../core/flipbook.js';
import { grabFrame } from '../../media/frameGrab.js';
import { paintCard } from '../../render/paintedCards.js';
import { stillAt } from '../../render/itemStills.js';
import { el } from '../elementBuilder.js';

function squareCanvas(background) {
  const canvas = el('canvas', { width: SIDE, height: SIDE });
  const context = canvas.getContext('2d');
  if (background) {
    const wash = context.createLinearGradient(0, 0, SIDE, SIDE);
    wash.addColorStop(0, '#7d1a22');
    wash.addColorStop(1, '#2f6b55');
    context.fillStyle = wash;
    context.fillRect(0, 0, SIDE, SIDE);
  }
  return { canvas, context };
}

async function sharpPicture({ media, store }, item, localT) {
  if (item.kind === 'image') {
    const id = pictureIdAt(item, localT);
    await media.picturesReady([id]);
    return media.pictureOf(id);
  }
  const blob = media.blobOf(item.mediaId);
  return blob && grabFrame(blob, sourceTimeAt(item, localT, store.project.media[item.mediaId].duration)).catch(() => null);
}

function fillSquare(context, picture, { x, width, height }) {
  const scale = Math.max(SIDE / width, SIDE / height);
  Object.assign(context, { imageSmoothingQuality: 'high' }).drawImage(picture, x, 0, width, height,
    (SIDE - width * scale) / 2, (SIDE - height * scale) / 2, width * scale, height * scale);
}

export async function stillOf(app, item, localT) {
  if (!item || item.kind === 'overlay') return squareCanvas(true).canvas;
  const { canvas, context } = squareCanvas(item.kind === 'text');
  if (item.kind === 'card') return paintCard(canvas, item.card);
  if (item.kind === 'text') {
    await loadFont(item.style.font, item.text);
    const raster = createTextRaster();
    const { source } = raster.source({ ...item, letterMotion: 'none', letterExit: 'none' }, 0, { width: 400 });
    const scale = Math.min(SIDE / source.width, SIDE / source.height) * 1.3;
    context.drawImage(source, (SIDE - source.width * scale) / 2, (SIDE - source.height * scale) / 2, source.width * scale, source.height * scale);
    return canvas;
  }
  const sharp = await sharpPicture(app, item, localT);
  if (sharp) {
    fillSquare(context, sharp, { x: 0, width: sharp.naturalWidth ?? sharp.width, height: sharp.naturalHeight ?? sharp.height });
    return canvas;
  }
  const still = stillAt({ media: app.media, project: app.store.project }, item, localT);
  if (!still) return squareCanvas(true).canvas;
  const image = new Image();
  image.src = still.url;
  await image.decode();
  const width = image.naturalWidth / still.count;
  fillSquare(context, image, { x: still.index * width, width, height: image.naturalHeight });
  return canvas;
}
