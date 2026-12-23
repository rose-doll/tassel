import { APP } from '../config/appConfig.js';
import { findOverlay } from '../config/overlays.js';
import { wholeTenths } from '../core/clockText.js';
import { PROPERTIES, visibleKeys } from '../core/keyframes.js';
import { el } from './elementBuilder.js';

export const BAR_HEIGHT = { clips: 56, layers: 34, songs: 38 };
export const BEATS_FROM_ZOOM = 22;
const MAX_TILES = 90;
const MAX_WAVE_PIXELS = 4096;
const STAR = { reach: 15, least: 4 };
const SHOWS_LENGTH = new Set(['video', 'image', 'card']);
const NAMED = new Set(['text', 'overlay']);
const LENGTH_LABEL = { start: 4, width: 44, besideStar: 13 };
const GRIP = { width: 18, least: 8, reach: 40 };

export function squareStill(still, side) {
  if (!still) return {};
  const { url, count, index, ratio } = still;
  const [width, height] = ratio > 1 ? [side * ratio, side] : [side, side / ratio];
  return {
    backgroundImage: `url(${url})`, backgroundSize: `${width * count}px ${height}px`,
    backgroundPosition: `${-index * width - (width - side) / 2}px ${-(height - side) / 2}px`,
  };
}

function filmTiles(item, stillOf, width, height) {
  const first = stillOf(0);
  if (!first) return [];
  const tileWidth = Math.max(Math.min(Math.max(first.ratio * height, 22), 100), width / MAX_TILES);
  const count = Math.ceil(width / tileWidth);
  return Array.from({ length: count }, (_, i) => {
    const localT = (((i + 0.5) * tileWidth) / width) * item.duration;
    const { url, count: pictures, index } = stillOf(localT) ?? first;
    return el('i', { className: 'film', style: {
      left: `${i * tileWidth}px`, width: `${tileWidth + 0.5}px`, backgroundImage: `url(${url})`,
      backgroundSize: `${tileWidth * pictures}px 100%`, backgroundPosition: `${-index * tileWidth}px 0`,
    } });
  });
}

function songWave(item, details, width, height) {
  const canvas = el('canvas', { width: Math.min(MAX_WAVE_PIXELS, Math.max(1, Math.round(width))), height });
  const context = canvas.getContext('2d');
  context.fillStyle = '#d98a86';
  for (let x = 0; x < canvas.width; x += 3) {
    const t = item.trimStart + (x / canvas.width) * item.duration * item.speed;
    const peak = details.peaks?.[Math.floor(t * APP.peaksPerSecond)] ?? 0;
    const tall = Math.max(1.5, peak * (height - 12));
    context.fillRect(x, (height - tall) / 2 + 3, 2, tall);
  }
  return canvas;
}

function songBeats(item, details, zoom) {
  if (zoom < BEATS_FROM_ZOOM || !details.beats) return [];
  return details.beats
    .map((beat) => (beat - item.trimStart) / item.speed)
    .filter((t) => t >= 0 && t <= item.duration)
    .map((t) => el('b', { className: item.followed ? 'beat' : 'beat resting', style: { left: `${t * zoom}px` } }));
}

const partsOf = new WeakMap();
const placed = new WeakMap();

function buildParts(node) {
  const content = el('div', { className: 'bar-content' });
  const grips = ['start', 'end'].map((side) => el('span', { className: `grip ${side}`, 'data-grip': side }));
  const length = el('span', { className: 'bar-length', 'aria-hidden': 'true' });
  node.append(content);
  return { content, grips, length, marks: [] };
}

const reachOf = (gap, toEdge) => Math.min(STAR.reach, Math.max(gap / 2, STAR.least), toEdge + STAR.least);

export function starReach(places, i, width) {
  const x = places[i];
  return [reachOf(x - (places[i - 1] ?? -Infinity), x), reachOf((places[i + 1] ?? Infinity) - x, width - x)];
}

const starTimes = (item) =>
  [...new Set(PROPERTIES.flatMap((prop) => visibleKeys(item, prop).map((k) => Math.round(k.t * 1000) / 1000)))].sort((a, b) => a - b);

export function clearOfStars(places, width) {
  const { start, width: wide, besideStar } = LENGTH_LABEL;
  const free = places.reduce((from, x) => (x + besideStar > from && x - besideStar < from + wide ? x + besideStar : from), start);
  return free + wide > width ? null : free;
}

function paintMarks(node, parts, item, times, zoom) {
  while (parts.marks.length > times.length) parts.marks.pop().remove();
  while (parts.marks.length < times.length) {
    const mark = el('button', { type: 'button', className: 'key-mark' });
    parts.marks.push(mark);
    node.append(mark);
  }
  const places = times.map((t) => t * zoom);
  times.forEach((t, i) => {
    const mark = parts.marks[i];
    const place = `${((t / item.duration) * 100).toFixed(4)}%`;
    const [before, after] = starReach(places, i, item.duration * zoom);
    mark.style.setProperty('--reach-before', `${before.toFixed(1)}px`);
    mark.style.setProperty('--reach-after', `${after.toFixed(1)}px`);
    if (mark.dataset.keyTime !== String(t)) {
      mark.dataset.keyTime = t;
      mark.setAttribute('aria-label', `Keyframe at ${(wholeTenths(t) / 10).toFixed(1)} seconds`);
    }
    if (placed.get(mark) === place) return;
    placed.set(mark, place);
    mark.style.left = place;
  });
}

function sizeGrips(node, [before, after]) {
  const sizes = { start: before, end: after };
  Object.entries(sizes).forEach(([side, room]) => {
    const wide = Math.min(Math.max(room / 3, GRIP.least), GRIP.width);
    node.style.setProperty(`--grip-${side}`, `${wide}px`);
    node.style.setProperty(`--reach-${side}`, `${Math.max(0, Math.min(room * 0.45, GRIP.reach) - wide)}px`);
  });
}

function barContent({ item, lane, details, stillOf, zoom }) {
  const width = item.duration * zoom;
  const height = BAR_HEIGHT[lane];
  const content = [];
  if (!NAMED.has(item.kind) && lane !== 'songs') content.push(...filmTiles(item, stillOf, width, height));
  if (lane === 'songs' && details) content.push(songWave(item, details, width, height), ...songBeats(item, details, zoom));
  if (NAMED.has(item.kind)) content.push(el('span', { className: 'bar-label' }, nameOf(item)));
  (item.effects ?? []).filter(({ span }) => span).forEach(({ span: [from, to] }) => content.push(el('i', { className: 'span-mark', style: { left: `${Math.max(0, from) * zoom}px`, width: `${(Math.min(to, item.duration) - Math.max(0, from)) * zoom}px` } })));
  if (lane === 'songs') content.push(el('span', { className: 'bar-label' }, details?.name ?? 'Song'));
  return content;
}

const OWN_NAMES = {
  text: ({ text }) => text || 'Text',
  card: () => 'Background',
  overlay: ({ overlay }) => findOverlay(overlay.id)?.label ?? 'Overlay',
};
export const nameOf = (item, details) => OWN_NAMES[item.kind]?.(item) ?? details?.name ?? 'Item';

export function paintBar(node, { item, lane, details, stillOf, zoom, selected, near = true, room = [Infinity, Infinity] }) {
  node.style.width = `${item.duration * zoom}px`;
  node.setAttribute('aria-pressed', String(selected));
  node.classList.toggle('muted', Boolean(item.muted));
  node.setAttribute('aria-label', `${nameOf(item, details)}, ${item.duration.toFixed(1)} seconds`);
  if (!partsOf.has(node)) partsOf.set(node, buildParts(node));
  const parts = partsOf.get(node);
  if (selected) sizeGrips(node, room);
  if (selected !== parts.selected) {
    parts.selected = selected;
    if (selected) node.append(...parts.grips); else parts.grips.forEach((grip) => grip.remove());
    if (selected && SHOWS_LENGTH.has(item.kind)) parts.content.after(parts.length); else parts.length.remove();
  }
  parts.length.textContent = `${Math.max(0.1, item.duration).toFixed(1)}s`;
  const times = selected ? starTimes(item) : [];
  paintMarks(node, parts, item, times, zoom);
  const labelStart = clearOfStars(times.map((t) => t * zoom), item.duration * zoom);
  parts.length.classList.toggle('under', labelStart === null);
  node.style.setProperty('--length-start', `${labelStart ?? 0}px`);
  const { duration, trimStart, speed, ramp, text, pages, card, mediaId, overlay } = item;
  const stamp = near ? JSON.stringify([zoom, duration, trimStart, speed, ramp, text, pages, card, mediaId, item.followed, overlay?.id, item.effects?.map(({ span }) => span), stillOf(0)?.url.length, details?.name]) : 'far';
  if (parts.stamp === stamp && parts.beats === details?.beats) return;
  parts.stamp = stamp;
  parts.beats = details?.beats;
  parts.content.replaceChildren(...(near ? barContent({ item, lane, details, stillOf, zoom }) : []));
}
