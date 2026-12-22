import { RAMP_SPEED, STEADY, addPoint, movePoint, removePoint } from '../../core/rampPoints.js';
import { el } from '../elementBuilder.js';

const VIEW = { width: 320, height: 150, left: 50, right: 16, top: 14 };
const PLOT_WIDTH = VIEW.width - VIEW.left - VIEW.right;
const LABEL_X = 38;
const REACH_PIXELS = 26;
const BEAT_PULL = 0.02;
const SPAN = Math.log(RAMP_SPEED.max / RAMP_SPEED.min);

const xOf = (u) => VIEW.left + u * PLOT_WIDTH;
const yOf = (speed) => VIEW.top + (1 - Math.log(speed / RAMP_SPEED.min) / SPAN) * (VIEW.height - VIEW.top * 2);
const uAt = (x) => (x - VIEW.left) / PLOT_WIDTH;
const speedAt = (y) => RAMP_SPEED.min * Math.exp((1 - (y - VIEW.top) / (VIEW.height - VIEW.top * 2)) * SPAN);

export function createRampEditor({ read, write, done, beats, onSnap }) {
  const graph = el('div', { className: 'curve-graph ramp-graph' });
  const remove = el('button', { type: 'button', className: 'soft-button', 'data-sound': 'remove', onClick: () => {
    write(removePoint(points(), chosen));
    chosen = null;
    done();
    refresh();
  } }, 'Remove this point');
  let chosen = null;
  let dragging = false;
  let caught = null;
  const points = () => read() ?? STEADY;

  function refresh() {
    const list = points();
    if (chosen !== null && chosen >= list.length) chosen = null;
    const line = list.map(([u, m], i) => `${i ? 'L' : 'M'}${xOf(u)} ${yOf(m)}`).join('');
    graph.innerHTML = `<svg viewBox="0 0 ${VIEW.width} ${VIEW.height}" role="img" aria-label="Velocity shape">
      ${beats().map((u) => `<path class="beat-line" d="M${xOf(u)} ${VIEW.top}V${VIEW.height - VIEW.top}"/>`).join('')}
      <path class="grid" d="M${xOf(0)} ${yOf(1)}H${xOf(1)}"/>
      <text x="${LABEL_X}" y="${VIEW.top + 5}">fast</text><text x="${LABEL_X}" y="${yOf(1) + 3.5}">normal</text><text x="${LABEL_X}" y="${VIEW.height - VIEW.top + 2}">slow</text>
      <path class="ramp-fill" d="${line}L${xOf(1)} ${VIEW.height}L${xOf(0)} ${VIEW.height}Z"/><path class="line" d="${line}"/>
      ${list.map(([u, m], i) => `<circle class="knob${i === chosen ? ' chosen' : ''}" cx="${xOf(u)}" cy="${yOf(m)}" r="8"/>`).join('')}</svg>`;
    remove.hidden = !(chosen > 0 && chosen < list.length - 1);
  }

  function placeOf(event) {
    const box = graph.firstElementChild.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * VIEW.width, y: ((event.clientY - box.top) / box.height) * VIEW.height };
  }

  function settle(u) {
    const beat = beats().find((b) => Math.abs(b - u) < BEAT_PULL) ?? null;
    if (beat !== null && beat !== caught) onSnap();
    caught = beat;
    return beat ?? u;
  }

  graph.addEventListener('pointerdown', (event) => {
    const { x, y } = placeOf(event);
    const gaps = points().map(([u, m]) => Math.hypot(xOf(u) - x, yOf(m) - y));
    const nearest = gaps.indexOf(Math.min(...gaps));
    if (gaps[nearest] <= REACH_PIXELS) chosen = nearest;
    else {
      const added = addPoint(points(), settle(uAt(x)), speedAt(y));
      if (!added) return;
      write(added.points);
      chosen = added.index;
    }
    dragging = true;
    graph.setPointerCapture(event.pointerId);
    refresh();
  });
  graph.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const { x, y } = placeOf(event);
    write(movePoint(points(), chosen, settle(uAt(x)), speedAt(y)));
    refresh();
  });
  const stop = () => { if (dragging) { dragging = false; done(); } };
  graph.addEventListener('pointerup', stop);
  graph.addEventListener('pointercancel', stop);
  refresh();
  return { node: el('div', { className: 'curve-editor' }, graph, remove), refresh };
}
