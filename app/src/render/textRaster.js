import { APP } from '../config/appConfig.js';
import { LETTER_EXITS, LETTER_MOTIONS } from '../config/textStyles.js';
import { exitSeconds, isMoving, leavingState, letterState, lettersOf, together } from '../core/letterMotion.js';
import { wrapText } from '../core/textLayout.js';
import { createWordFinder } from '../core/wordColours.js';
import { fontCss, fontReady, loadFont } from './fontLoading.js';

const SHARPNESS = 1.5;
const LINE_HEIGHT = 1.18;
const MAX_SIDE = 4000;
const WRAP_SHARE = 0.92;
const RAD = Math.PI / 180;

function measure(context, item, pixels, limit) {
  context.font = fontCss(item.style.font, pixels);
  const widthOf = (words) => context.measureText(words).width;
  const lines = wrapText(item.text || ' ', widthOf, limit).map((line) => {
    const letters = lettersOf(line);
    const edges = [0, ...letters.map((_, i) => widthOf(letters.slice(0, i + 1).join('')))];
    return { width: edges.at(-1), placed: letters.map((letter, i) => ({ letter, centre: (edges[i] + edges[i + 1]) / 2 })) };
  });
  const pad = pixels * 0.9;
  return {
    lines, pad, pixels,
    width: Math.ceil(Math.max(...lines.map((line) => line.width), pixels) + pad * 2),
    height: Math.ceil(lines.length * pixels * LINE_HEIGHT + pad * 2),
  };
}

function layOut(context, item, pixels, limit) {
  const layout = measure(context, item, pixels, limit);
  const shrink = Math.min(1, MAX_SIDE / Math.max(layout.width, layout.height));
  return shrink < 1 ? { ...measure(context, item, pixels * shrink, limit * shrink), shrink } : { ...layout, shrink };
}

function paintLetter(context, letter, style, pixels) {
  context.fillStyle = style.color;
  if (style.decoration === 'outline') {
    context.strokeStyle = style.accent;
    context.lineJoin = 'round';
    context.lineWidth = pixels * 0.16;
    context.strokeText(letter, 0, 0);
  }
  if (style.decoration === 'shadow') {
    context.shadowColor = style.accent;
    context.shadowOffsetX = pixels * 0.05;
    context.shadowOffsetY = pixels * 0.06;
  }
  if (style.decoration === 'glow') {
    context.shadowColor = style.accent;
    context.shadowBlur = pixels * 0.35;
    context.fillText(letter, 0, 0);
  }
  context.fillText(letter, 0, 0);
}

function paint(canvas, item, { localT, left }, wantedPixels, limit) {
  const context = canvas.getContext('2d');
  const layout = layOut(context, item, wantedPixels, limit);
  const { pixels } = layout;
  canvas.width = layout.width;
  canvas.height = layout.height;
  context.font = fontCss(item.style.font, pixels);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const motion = LETTER_MOTIONS.find((m) => m.id === item.letterMotion);
  const exit = LETTER_EXITS.find((e) => e.id === item.letterExit);
  const count = layout.lines.reduce((sum, line) => sum + line.placed.length, 0);
  const wordOf = createWordFinder(item.text);
  let index = 0;
  layout.lines.forEach((line, row) => {
    const edge = (canvas.width - line.width) / 2;
    const y = layout.pad + (row + 0.5) * pixels * LINE_HEIGHT;
    line.placed.forEach(({ letter, centre }) => {
      const state = together(letterState(motion, index, localT), leavingState(exit, index, count, left, item.duration));
      const color = item.wordColours?.[wordOf(letter)] ?? item.style.color;
      index += 1;
      if (state.alpha <= 0) return;
      context.save();
      context.globalAlpha = state.alpha;
      context.translate(edge + centre + state.x * pixels, y + state.y * pixels);
      context.rotate(state.rotation * RAD);
      context.scale(state.scale, state.scale);
      paintLetter(context, letter, { ...item.style, color }, pixels);
      context.restore();
    });
  });
  return layout.shrink;
}

export function createTextRaster(onFontReady = () => {}) {
  const sheets = new Map();
  return {
    source(item, itemT, frame) {
      const localT = itemT + (item.letterOffset ?? 0);
      const pixels = Math.max(4, item.style.size * frame.width * SHARPNESS);
      const motion = LETTER_MOTIONS.find((m) => m.id === item.letterMotion);
      const letters = lettersOf(item.text).length;
      const left = item.duration - itemT;
      const leaving = left < exitSeconds(LETTER_EXITS.find((e) => e.id === item.letterExit), letters, item.duration);
      const moving = leaving || isMoving(motion, letters, localT);
      const ready = fontReady(item.style.font, item.text);
      const stamp = JSON.stringify([ready, item.text, item.style, item.letterMotion, item.letterExit, item.wordColours, pixels, frame.width, moving ? [localT, left] : 'still']);
      if (!ready) loadFont(item.style.font, item.text).then(onFontReady);
      let sheet = sheets.get(item.id);
      if (!sheet) {
        sheet = { canvas: document.createElement('canvas'), stamp: null, shrink: 1 };
      }
      sheets.delete(item.id);
      sheets.set(item.id, sheet);
      if (sheets.size > APP.keptTexts) sheets.delete(sheets.keys().next().value);
      if (sheet.stamp !== stamp) {
        sheet.shrink = paint(sheet.canvas, item, moving ? { localT, left } : { localT: 1e6, left: Infinity }, pixels, frame.width * WRAP_SHARE * SHARPNESS);
        sheet.stamp = stamp;
      }
      const scale = 1 / (SHARPNESS * sheet.shrink);
      return { source: sheet.canvas, width: sheet.canvas.width * scale, height: sheet.canvas.height * scale, stamp };
    },
    clear: () => sheets.clear(),
  };
}
