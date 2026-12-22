import { moveClipTo } from '../core/projectEdits.js';
import { startOf } from '../core/timelineMath.js';
import { stillAt } from '../render/itemStills.js';
import { el } from './elementBuilder.js';
import { BAR_HEIGHT, squareStill } from './timelineItems.js';

const SIDE = BAR_HEIGHT.clips;
const PITCH = SIDE + 6;
const EDGE = { reach: 44, pixelsPerSecond: 420 };

export function carryClip({ node, app, id, x, top }) {
  const { store, media, session, player, sounds } = app;
  const { clips } = store.project;
  const from = clips.findIndex((clip) => clip.id === id);
  const left = node.getBoundingClientRect().left;
  const width = node.clientWidth;
  let finger = x - left;
  let offset = finger - (from + 0.5) * PITCH;
  let to = from;
  let previous = performance.now();

  const tiles = clips.map((clip) => el('i', {
    className: clip.id === id ? 'carried' : '', style: squareStill(stillAt({ media, project: store.project }, clip, clip.duration / 2), SIDE),
  }));
  const row = el('div', { className: 'clip-row', style: { top: `${top}px`, height: `${SIDE}px` } }, tiles);
  node.append(row);
  node.classList.add('reordering');
  sounds.play('open');

  function place() {
    const wanted = Math.min(Math.max(Math.floor((finger - offset) / PITCH), 0), clips.length - 1);
    if (wanted !== to) { to = wanted; sounds.play('snap'); }
    tiles.forEach((tile, i) => {
      const shift = i > from && i <= to ? -1 : i < from && i >= to ? 1 : 0;
      const at = i === from ? finger - SIDE / 2 : offset + (i + shift) * PITCH + (PITCH - SIDE) / 2;
      tile.style.transform = `translateX(${at}px)${i === from ? ' translateY(-8px) scale(1.12)' : ''}`;
    });
  }

  function slide(now) {
    handle = requestAnimationFrame(slide);
    const step = (EDGE.pixelsPerSecond * Math.min(now - previous, 50)) / 1000;
    previous = now;
    if (finger < EDGE.reach && offset < EDGE.reach) offset += step;
    else if (finger > width - EDGE.reach && offset + clips.length * PITCH > width - EDGE.reach) offset -= step;
    else return;
    place();
  }
  let handle = requestAnimationFrame(slide);
  place();

  return {
    move(clientX) { finger = clientX - left; place(); },
    drop(keep) {
      cancelAnimationFrame(handle);
      row.remove();
      node.classList.remove('reordering');
      if (!keep) return;
      store.apply((project) => moveClipTo(project, id, to));
      session.select(id);
      if (to !== from) player.seek(startOf(store.project, id) + 0.01);
    },
  };
}
