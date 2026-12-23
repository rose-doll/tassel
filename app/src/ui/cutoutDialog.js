import { swapPicture } from '../core/footageEdits.js';
import { pictureIdAt } from '../core/flipbook.js';
import { askBeforeLosing } from './choiceDialog.js';
import { chips, iconButton, slider } from './controls.js';
import { createCutoutCanvas } from './cutoutCanvas.js';
import { el } from './elementBuilder.js';
import { openPictureDesk } from './pictureDesk.js';
import { NO_SPACE, isOutOfSpace } from './spaceMessages.js';

const WAYS = [{ id: 'area', label: 'Tap area' }, { id: 'trace', label: 'Trace' }, { id: 'rub', label: 'Erase' }, { id: 'back', label: 'Bring back' }];
const SIDES = [{ id: 'keep', label: 'Keep what I trace' }, { id: 'erase', label: 'Erase what I trace' }];
const HINTS = {
  area: 'Tap a part to erase it. Slide "Reach" up to erase more colours.',
  trace: 'Draw all the way around with one finger, then lift it.',
  rub: 'Rub over what you want to erase. Two fingers zoom in.',
  back: 'Rub over anything you erased by mistake.',
};
const LEAST_TRACE = 8;
const percent = (v) => `${Math.round(v * 100)}%`;

const loaded = async (url) => { const image = new Image(); image.src = url; await image.decode(); return image; };

export async function cutOutByHand(app, item, localT) {
  const { media, store, notices } = app;
  const id = pictureIdAt(item, localT);
  const details = store.project.media[id];
  const wholeId = details.madeFrom ?? id;
  const [whole, cut] = await Promise.all([loaded(media.urlOf(wholeId)), details.madeFrom ? loaded(media.urlOf(id)) : null]);
  const work = createCutoutCanvas(whole, cut);
  let way = 'area';
  let side = 'keep';
  let [reach, size] = [0.12, 0.06];
  let points = [];

  function onFinger(kind, point) {
    if (kind === 'down') {
      points = [point];
      if (way === 'rub' || way === 'back') { work.beginBrush(); work.brush(point, point, size / desk.zoom, way === 'back'); }
    } else if (kind === 'move') {
      const last = points.at(-1);
      points.push(point);
      if (way === 'trace') work.drawTrace(points);
      if (way === 'rub' || way === 'back') work.brush(last, point, size / desk.zoom, way === 'back');
    } else if (kind === 'cancel') {
      if (way === 'rub' || way === 'back') work.undo(); else work.show();
      points = [];
    } else {
      if (way === 'area' && points.length && !work.eraseAround(points[0], reach)) notices.say('That part is already erased.');
      if (way === 'trace') { if (points.length >= LEAST_TRACE) work.useTrace(points, side === 'keep'); else work.show(); }
      points = [];
      app.sounds.play('snap');
    }
    refresh();
  }

  const ways = chips({ options: WAYS, className: 'even', read: () => way, choose(id) { way = id; work.showGhost(id === 'back'); refresh(); } });
  const sides = chips({ options: SIDES, className: 'even', read: () => side, choose(id) { side = id; refresh(); } });
  const amount = slider({ label: 'Reach', min: 0.02, max: 0.5, format: percent, read: () => reach, write(v) { reach = v; } });
  const brush = slider({ label: 'Brush', min: 0.01, max: 0.25, format: percent, read: () => size, write(v) { size = v; } });
  const undo = iconButton('undo', 'Undo', () => { work.undo(); refresh(); });
  const again = el('button', { type: 'button', className: 'soft-button', onClick() { work.startAgain(); refresh(); } }, 'Undo everything');
  const hint = el('p', { className: 'hint' });

  function refresh() {
    ways.refresh();
    sides.refresh();
    amount.refresh();
    brush.refresh();
    amount.node.hidden = way !== 'area';
    sides.node.hidden = way !== 'trace';
    brush.node.hidden = way !== 'rub' && way !== 'back';
    undo.disabled = !work.changed;
    hint.textContent = HINTS[way];
  }

  async function save() {
    if (!work.changed) return true;
    if (work.empty) { notices.problem('This would erase everything. Tap Undo, or bring some of it back.'); return false; }
    notices.busy('Cutting it out');
    try {
      const file = new File([await work.finished(details.name)], `${details.name}.png`, { type: 'image/png' });
      const made = { ...await media.add(file, { asPage: Boolean(item.pages) }), name: details.name, madeAt: details.madeAt, madeFrom: wholeId };
      store.apply((project) => swapPicture(project, item.id, id, made));
      return true;
    } catch (error) {
      console.error(error);
      notices.problem(isOutOfSpace(error) ? NO_SPACE : error.name === 'ImportProblem' ? error.message : 'That did not work. Please try again.');
      return false;
    } finally {
      notices.busy(null);
    }
  }

  const desk = openPictureDesk({
    title: 'Cutout', picture: work.canvas, ratio: work.ratio, onFinger, onDone: save,
    mayLeave: async () => !work.changed || askBeforeLosing({ title: 'Stop cutting out?', detail: 'The parts you erased here will not be saved.', keep: 'Keep cutting', lose: 'Close without saving' }),
    tools: [ways.node, amount.node, sides.node, brush.node, hint, el('div', { className: 'desk-row' }, undo, again)],
  });
  refresh();
}
