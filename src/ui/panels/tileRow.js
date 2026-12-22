import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';

export function createTileRow({ allLabel, openAll, draw, isOn, choose }) {
  const node = el('div', { className: 'tile-row' });
  let buttons = [];
  let shown = [];
  const all = el('button', { type: 'button', className: 'tile all-tiles', 'data-sound': 'open', onClick: openAll }, el('i', {}, icon('search')), el('span', {}, allLabel));
  const refresh = () => buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(isOn(shown[i].id))));
  return {
    node, refresh,
    show(options) {
      shown = options;
      buttons = options.map((option) => el('button', { type: 'button', className: 'tile', onClick: () => choose(option.id) }, draw(option), el('span', {}, option.label)));
      node.replaceChildren(all, ...buttons);
      refresh();
    },
  };
}
