import { cropToRatio, dragCorner, slideCrop, tidyCrop } from '../core/cropShape.js';
import { updateItem } from '../core/projectEdits.js';
import { pictureIdAt } from '../core/flipbook.js';
import { sourceTimeAt } from '../core/timelineMath.js';
import { WHOLE } from '../core/layerTransform.js';
import { keepUsualFraming } from '../core/framingUpkeep.js';
import { aspectRatio } from '../core/videoShape.js';
import { grabFrame } from '../media/frameGrab.js';
import { askBeforeLosing } from './choiceDialog.js';
import { chips } from './controls.js';
import { el } from './elementBuilder.js';
import { openPictureDesk } from './pictureDesk.js';

const CORNERS = { nw: 'Top left', ne: 'Top right', sw: 'Bottom left', se: 'Bottom right' };
const SHAPES = [{ id: 'free', label: 'Free' }, { id: 'video', label: 'Video shape' }, { id: '1:1', label: 'Square' }, { id: '4:5', label: '4:5' }, { id: '16:9', label: '16:9' }];
const PREVIEW_SIDE = 1000;

async function fullPicture({ media, store }, item, localT) {
  const id = pictureIdAt(item, localT);
  const source = item.kind === 'video' ? await grabFrame(media.blobOf(id), sourceTimeAt(item, localT, store.project.media[id].duration)) : media.pictureOf(id);
  const [wide, tall] = [source.naturalWidth ?? source.width, source.naturalHeight ?? source.height];
  const shrink = Math.min(1, PREVIEW_SIDE / Math.max(wide, tall));
  const canvas = el('canvas', { width: Math.round(wide * shrink), height: Math.round(tall * shrink) });
  const context = canvas.getContext('2d');
  if (item.flipped) { context.translate(canvas.width, 0); context.scale(-1, 1); }
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, ratio: wide / tall };
}
const asSeen = ([left, top, width, height], flipped) => (flipped ? [1 - left - width, top, width, height] : [left, top, width, height]);

export async function openCropDialog(app, item, localT) {
  const { store } = app;
  const { canvas, ratio } = await fullPicture(app, item, localT);
  let crop = asSeen(item.crop ?? WHOLE, item.flipped);
  const before = JSON.stringify(crop);
  let shape = 'free';
  const ratioOf = () => (shape === 'free' ? null : aspectRatio(shape === 'video' ? store.project.aspect : shape));

  const corners = Object.entries(CORNERS).map(([id, label]) => el('span', { className: `crop-corner ${id}`, 'data-corner': id, 'aria-label': label }));
  const box = el('div', { className: 'crop-box' }, corners);
  const picture = el('div', { className: 'crop-picture' }, canvas, box);
  let drag = null;
  function place() {
    const [left, top, width, height] = crop;
    Object.assign(box.style, { left: `${left * 100}%`, top: `${top * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` });
    shapes.refresh();
  }
  box.addEventListener('pointerdown', (event) => {
    box.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, crop, corner: event.target.dataset.corner };
  });
  box.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const { width, height } = picture.getBoundingClientRect();
    const [dx, dy] = [(event.clientX - drag.x) / width, (event.clientY - drag.y) / height];
    const wanted = ratioOf();
    crop = drag.corner ? dragCorner(drag.crop, drag.corner, dx, dy, wanted && wanted / ratio) : slideCrop(drag.crop, dx, dy);
    place();
  });
  ['pointerup', 'pointercancel'].forEach((name) => box.addEventListener(name, () => { drag = null; }));

  const shapes = chips({ options: SHAPES, className: 'scrolling', read: () => shape, choose(id) {
    shape = id;
    if (ratioOf()) crop = cropToRatio(ratioOf(), ratio);
    place();
  } });
  const whole = el('button', { type: 'button', className: 'soft-button', onClick() { shape = 'free'; crop = [...WHOLE]; place(); } }, 'Use the whole picture');
  place();
  openPictureDesk({
    title: 'Crop', picture, ratio, tools: [shapes.node, el('p', { className: 'hint' }, 'Drag a corner, or slide the box.'), whole],
    mayLeave: async () => JSON.stringify(crop) === before || askBeforeLosing({ title: 'Stop cropping?', detail: 'The crop you made here will not be saved.', keep: 'Keep cropping', lose: 'Close without saving' }),
    onDone() {
      const kept = tidyCrop(asSeen(crop, item.flipped));
      if (JSON.stringify(kept) !== JSON.stringify(item.crop ?? null)) store.apply((project) => keepUsualFraming(project, updateItem(project, item.id, (it) => ({ ...it, crop: kept }))));
    },
  });
}
