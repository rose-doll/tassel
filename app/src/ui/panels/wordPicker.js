import { wordsOf } from '../../core/wordColours.js';
import { el } from '../elementBuilder.js';

export function createWordPicker({ item, change, onPick }) {
  const row = el('div', { className: 'chips scrolling words', role: 'group', 'aria-label': 'Words' });
  const plain = el('button', { type: 'button', className: 'chip quiet', onClick: () => change((it) => ({
    ...it, wordColours: Object.fromEntries(Object.entries(it.wordColours).filter(([place]) => !picked.has(Number(place)))),
  })) }, 'Same as the rest');
  const node = el('div', { className: 'stack' }, el('p', { className: 'hint' }, 'Tap a word to give it its own colour.'), row, plain);
  const picked = new Set();
  let shown = '';

  function refresh() {
    const words = wordsOf(item().text);
    [...picked].filter((place) => place >= words.length).forEach((place) => picked.delete(place));
    node.hidden = words.length < 2;
    const colours = item().wordColours ?? {};
    const stamp = JSON.stringify([words, colours, [...picked]]);
    plain.hidden = ![...picked].some((place) => colours[place]);
    if (stamp === shown) return;
    shown = stamp;
    const { scrollLeft } = row;
    row.replaceChildren(...words.map((word, place) => el('button', {
      type: 'button', className: 'chip', 'aria-pressed': String(picked.has(place)), style: { color: colours[place] ?? '' },
      onClick() { if (!picked.delete(place)) picked.add(place); onPick(); },
    }, el('span', {}, word))));
    row.scrollLeft = scrollLeft;
  }

  return {
    node, refresh,
    get active() { return picked.size > 0; },
    colour: () => item().wordColours?.[[...picked][0]] ?? item().style.color,
    paint: (colour, step) => change((it) => ({ ...it, wordColours: { ...it.wordColours, ...Object.fromEntries([...picked].map((place) => [place, colour])) } }), step),
  };
}
