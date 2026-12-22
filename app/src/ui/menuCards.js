import { cardToShow } from '../core/menuCardRules.js';
import { cleanUp, el } from './elementBuilder.js';

export const actionCard = ({ label, title, button, onPress }) => el('section', { className: 'menu-card', 'aria-label': label },
  el('b', {}, title), el('button', { type: 'button', className: 'main-button', onClick: onPress }, button));

export const adviceCard = ({ label, title, lines }) => el('section', { className: 'menu-card', 'aria-label': label },
  el('b', {}, title), lines.map((line) => el('p', { className: 'hint' }, line)));

export function createMenuCards(inOrder) {
  function refresh() {
    const shown = cardToShow(inOrder.map(({ node, source }) => ({ node, isWanted: source.isWanted })));
    inOrder.forEach(({ node }) => { node.hidden = node !== shown?.node; });
  }
  const offs = inOrder.map(({ source }) => source.subscribe(refresh));
  refresh();
  return { nodes: inOrder.map(({ node }) => node), destroy: () => cleanUp(offs) };
}
