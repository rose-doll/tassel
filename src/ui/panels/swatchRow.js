import { anyColour, chips } from '../controls.js';
import { el } from '../elementBuilder.js';

export function swatchRow({ label, colours, read, write, done, step }) {
  const row = chips({
    className: 'scrolling swatches', read, choose: (colour) => write(colour),
    options: colours.map((colour) => ({ id: colour, label: `${label} ${colour}`, content: el('i', { style: { background: colour } }) })),
  });
  const any = anyColour({ label: `Any ${label.toLowerCase()}`, preset: (colour) => colours.includes(colour), read, done, write: (colour) => write(colour, step) });
  row.node.prepend(any.node);
  const name = el('span', {}, label);
  return { node: el('div', { className: 'labelled' }, name, row.node), rename(words) { name.textContent = words; }, refresh() { row.refresh(); any.refresh(); } };
}
