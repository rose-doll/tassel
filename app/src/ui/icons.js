import { ICON_SHAPES } from '../config/iconShapes.js';
import { nibStroke } from './nibStroke.js';

const drawn = new Map();

function draw({ line, tone, solid, beads = [] }) {
  return `<svg viewBox="0 0 24 24">${tone ? `<path class="tone" d="${tone}"/>` : ''}${solid ? `<path class="solid" d="${solid}"/>` : ''}`
    + `${line ? nibStroke(line) : ''}${beads.map(([x, y, r]) => `<circle class="bead" cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>`;
}

export function icon(name) {
  if (!drawn.has(name)) drawn.set(name, draw(ICON_SHAPES[name] ?? {}));
  const holder = document.createElement('span');
  holder.className = 'icon';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = drawn.get(name);
  return holder;
}
