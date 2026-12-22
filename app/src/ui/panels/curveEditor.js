import { EASINGS } from '../../config/easings.js';
import { easeValue } from '../../core/easing.js';
import { chips } from '../controls.js';
import { el } from '../elementBuilder.js';

const VIEW = { width: 320, height: 148, side: 20, top: 8, rail: 136 };
const RANGE = { min: -0.4, max: 1.62 };
const PLOT_HEIGHT = 116;
const STEPS = 60;
const LOOP = { duration: 1900, moving: 0.72 };

const xOf = (u) => VIEW.side + u * (VIEW.width - VIEW.side * 2);
const yOf = (v) => VIEW.top + ((RANGE.max - v) / (RANGE.max - RANGE.min)) * PLOT_HEIGHT;
const railX = (v) => xOf((v - RANGE.min) / (RANGE.max - RANGE.min));
const samples = (ease) => Array.from({ length: STEPS + 1 }, (_, i) => ({ u: i / STEPS, v: easeValue(ease, i / STEPS) }));
const lineOf = (points, x, y) => points.map(({ u, v }, i) => `${i ? 'L' : 'M'}${x(u).toFixed(1)} ${y(v).toFixed(1)}`).join('');

const miniCurve = (ease) => {
  const holder = el('i', { className: 'mini-curve' });
  const line = lineOf(samples(ease), (u) => 5 + u * 42, (v) => 29 - v * 20);
  holder.innerHTML = `<svg viewBox="0 0 52 36"><path class="mini-fill" d="${line}L47 32L5 32Z"/><path d="${line}"/><circle cx="5" cy="29" r="2.6"/><circle cx="47" cy="9" r="2.6"/></svg>`;
  return holder;
};

export function createCurveEditor({ read, write, done }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const graph = el('div', { className: 'curve-graph' });
  const sameEase = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const names = chips({
    className: 'scrolling', options: EASINGS.map((easing) => ({ ...easing, content: miniCurve(easing.ease) })),
    read: () => EASINGS.find(({ ease }) => sameEase(ease, read()))?.id,
    choose: (id) => write(EASINGS.find((easing) => easing.id === id).ease),
  });
  let handle = null;
  let drawn = '';
  let beads = [];

  function runBeads(points) {
    if (calm) return;
    const travel = (place) => [...points.map(({ u, v }) => ({ offset: u * LOOP.moving, translate: place(u, v) })), { offset: 1, translate: place(1, 1) }];
    const options = { duration: LOOP.duration, iterations: Infinity };
    beads = [
      graph.querySelector('.runner').animate(travel((u, v) => `${xOf(u)}px ${yOf(v)}px`), options),
      graph.querySelector('.rail-bead').animate(travel((u, v) => `${railX(v)}px ${VIEW.rail}px`), options),
    ];
  }
  const stopBeads = () => beads.splice(0).forEach((bead) => bead.cancel());

  function refresh() {
    const ease = read();
    names.refresh();
    if (!ease || JSON.stringify(ease) === drawn) return;
    drawn = JSON.stringify(ease);
    stopBeads();
    const [x1, y1, x2, y2] = ease.p ?? [];
    const handles = ease.p ? `
      <path class="arm" d="M${xOf(0)} ${yOf(0)}L${xOf(x1)} ${yOf(y1)}M${xOf(1)} ${yOf(1)}L${xOf(x2)} ${yOf(y2)}"/>
      <circle class="knob" cx="${xOf(x1)}" cy="${yOf(y1)}" r="8"/><circle class="knob" cx="${xOf(x2)}" cy="${yOf(y2)}" r="8"/>` : '';
    const points = samples(ease);
    const line = lineOf(points, xOf, yOf);
    graph.innerHTML = `<svg viewBox="0 0 ${VIEW.width} ${VIEW.height}" role="img" aria-label="Easing curve">
      <path class="grid" d="M${xOf(0)} ${yOf(0)}H${xOf(1)}M${xOf(0)} ${yOf(1)}H${xOf(1)}"/>
      <path class="ramp-fill" d="${line}L${xOf(1)} ${yOf(0)}L${xOf(0)} ${yOf(0)}Z"/><path class="line" d="${line}"/>
      <circle class="end" cx="${xOf(0)}" cy="${yOf(0)}" r="4"/><circle class="end" cx="${xOf(1)}" cy="${yOf(1)}" r="4"/>
      <path class="rail" d="M${xOf(0)} ${VIEW.rail}H${xOf(1)}M${railX(0)} ${VIEW.rail - 5}v10M${railX(1)} ${VIEW.rail - 5}v10"/>
      <circle class="runner" r="5"/><circle class="rail-bead" r="6"/>${handles}</svg>`;
    runBeads(points);
  }

  function pointAt(event) {
    const box = graph.firstElementChild.getBoundingClientRect();
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height);
    const x = (event.clientX - box.left - (box.width - VIEW.width * scale) / 2) / scale;
    const y = (event.clientY - box.top - (box.height - VIEW.height * scale) / 2) / scale;
    return {
      x: Math.min(Math.max((x - VIEW.side) / (VIEW.width - VIEW.side * 2), 0), 1),
      y: Math.min(Math.max(RANGE.max - ((y - VIEW.top) / PLOT_HEIGHT) * (RANGE.max - RANGE.min), RANGE.min), RANGE.max),
    };
  }

  graph.addEventListener('pointerdown', (event) => {
    const ease = read();
    if (!ease?.p) return;
    const { x, y } = pointAt(event);
    const [x1, y1, x2, y2] = ease.p;
    handle = Math.hypot(xOf(x) - xOf(x1), yOf(y) - yOf(y1)) < Math.hypot(xOf(x) - xOf(x2), yOf(y) - yOf(y2)) ? 0 : 2;
    graph.setPointerCapture(event.pointerId);
  });
  graph.addEventListener('pointermove', (event) => {
    if (handle === null) return;
    const { x, y } = pointAt(event);
    const p = [...read().p];
    p.splice(handle, 2, Math.round(x * 100) / 100, Math.round(y * 100) / 100);
    write({ kind: 'bezier', p }, 'curve');
  });
  const stop = () => { if (handle !== null) { handle = null; done(); } };
  graph.addEventListener('pointerup', stop);
  graph.addEventListener('pointercancel', stop);
  refresh();
  return { node: el('div', { className: 'curve-editor' }, names.node, graph), refresh, destroy: stopBeads };
}
