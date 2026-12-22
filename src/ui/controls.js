import { el } from './elementBuilder.js';
import { icon } from './icons.js';
import { keepStillWhileScrolling } from './scrollSafeSlider.js';

export function slider({ label, min, max, step = 0.01, read, write, done, format = (v) => v, rest = min }) {
  const output = el('output', {});
  const input = el('input', { type: 'range', min, max, step, 'aria-label': label });
  const refresh = () => {
    const value = read();
    if (Number(input.value) !== value) input.value = value;
    const [from, to] = [rest, Number(input.value)].sort((a, b) => a - b).map((v) => `${((v - min) / (max - min)) * 100}%`);
    input.style.setProperty('--from', from);
    input.style.setProperty('--to', to);
    output.textContent = format(value);
  };
  keepStillWhileScrolling(input);
  input.addEventListener('input', () => write(Number(input.value)));
  input.addEventListener('change', () => done?.());
  refresh();
  return { node: el('label', { className: 'slider' }, el('span', {}, label), input, output), refresh };
}

export function chips({ options, read, choose, className = '' }) {
  const buttons = options.map((option) => el('button', {
    type: 'button', className: 'chip', onClick: () => choose(option.id), 'aria-label': option.label,
  }, option.content ?? null, el('span', {}, option.label)));
  const refresh = () => {
    const current = read();
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(options[i].id === current)));
  };
  refresh();
  return { node: el('div', { className: `chips ${className}` }, buttons), refresh };
}

export function anyColour({ label, preset, read, write, done }) {
  const input = el('input', { type: 'color', 'aria-label': label });
  const node = el('label', { className: 'any-colour' }, input, el('i', {}));
  const refresh = () => {
    const color = read();
    if (color && input.value !== color) input.value = color;
    const own = Boolean(color) && !preset(color);
    node.classList.toggle('chosen', own);
    node.style.setProperty('--own', own ? color : 'transparent');
  };
  input.addEventListener('input', () => write(input.value));
  input.addEventListener('change', () => done?.());
  refresh();
  return { node, refresh };
}

export function toggle({ label, read, write }) {
  const button = el('button', { type: 'button', className: 'switch', role: 'switch', onClick: () => write(!read()) },
    el('span', {}, label), el('i', {}));
  const refresh = () => button.setAttribute('aria-checked', String(Boolean(read())));
  refresh();
  return { node: button, refresh };
}

export const iconButton = (name, label, onClick, extra = {}) =>
  el('button', { type: 'button', className: 'icon-button', 'aria-label': label, onClick, ...extra }, icon(name));

export const aspectIcon = (ratio, size = 26, content = null) => el('i', { className: 'aspect', style: {
  width: `${Math.round(size * Math.min(1, ratio))}px`, aspectRatio: ratio,
} }, content);

export function tapSoundButton(preferences) {
  const button = el('button', { type: 'button', className: 'sound-button', 'data-sound': 'none' });
  const refresh = () => {
    const on = preferences.values.tapSounds;
    button.replaceChildren(icon(on ? 'volume' : 'muted'), el('span', {}, on ? 'Tap sounds on' : 'Tap sounds off'));
    button.setAttribute('aria-pressed', String(on));
  };
  button.addEventListener('click', () => { preferences.set('tapSounds', !preferences.values.tapSounds); refresh(); });
  refresh();
  return button;
}

export function panelFrame({ title, extra = null, onClose, body }) {
  return el('section', { className: 'panel', 'aria-label': title },
    el('header', {}, el('h2', {}, title), extra, iconButton('check', 'Done', onClose, { 'data-sound': 'close' })),
    el('div', { className: 'panel-body' }, body));
}
