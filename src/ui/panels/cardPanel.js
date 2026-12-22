import { CARD_COLOURS, CARD_STYLES } from '../../config/colourCards.js';
import { paintedCard } from '../../render/paintedCards.js';
import { chips } from '../controls.js';
import { el } from '../elementBuilder.js';
import { assemblePanel, itemContext } from './panelContext.js';
import { swatchRow } from './swatchRow.js';

const SIDE = 44;

export function createCardPanel(app) {
  const { item, change, done } = itemContext(app);
  const card = () => item()?.card ?? {};
  const recolour = (patch, step) => change((it) => ({ ...it, card: { ...it.card, ...patch } }), step);
  const samples = CARD_STYLES.map(({ id }) => ({ id, canvas: el('canvas', { width: SIDE * 2, height: SIDE * 2 }) }));
  const styles = chips({
    className: 'scrolling card-styles', read: () => card().style, choose: (style) => recolour({ style }),
    options: CARD_STYLES.map((option, i) => ({ ...option, content: samples[i].canvas })),
  });
  let painted = '';
  const looks = { node: styles.node, refresh() {
    styles.refresh();
    const { colour, second } = card();
    if (!colour || painted === colour + second) return;
    painted = colour + second;
    samples.forEach(({ id, canvas }) => Object.assign(canvas.getContext('2d'), { imageSmoothingQuality: 'high' }).drawImage(paintedCard({ style: id, colour, second }, 1).canvas, 0, 0, canvas.width, canvas.height));
  } };
  const main = swatchRow({ label: 'Colour', colours: CARD_COLOURS, read: () => card().colour, done, step: 'card-colour', write: (colour, step) => recolour({ colour }, step) });
  const second = swatchRow({ label: 'Second', colours: CARD_COLOURS, read: () => card().second, done, step: 'card-second', write: (colour, step) => recolour({ second: colour }, step) });
  const secondRow = { node: second.node, refresh() { second.refresh(); second.node.hidden = card().style === 'plain'; } };
  const panel = assemblePanel(app, 'Background', [looks, main, secondRow]);
  panel.refresh();
  return panel;
}
