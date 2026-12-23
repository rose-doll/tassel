import { pictureIdAt } from '../core/flipbook.js';
import { stripIndexAt } from '../core/timelineMath.js';
import { cardStamp, paintCard } from './paintedCards.js';

const SMALL_HEIGHT = 96;
const MOST_CARDS = 100;
const small = new Map();

function cardStill(card) {
  const stamp = cardStamp(card, 1);
  if (!small.has(stamp)) {
    const still = document.createElement('canvas');
    still.width = SMALL_HEIGHT;
    still.height = SMALL_HEIGHT;
    small.set(stamp, paintCard(still, card).toDataURL('image/png'));
    still.width = 0;
    if (small.size > MOST_CARDS) small.delete(small.keys().next().value);
  }
  return { url: small.get(stamp), count: 1, index: 0, ratio: 1 };
}

export function stillAt({ media, project }, item, localT) {
  if (item.kind === 'card') return cardStill(item.card);
  if (item.kind === 'overlay') return null;
  const id = pictureIdAt(item, localT);
  const [strip, details] = [media.stripOf(id), project.media[id]];
  if (!strip || !details) return null;
  return { url: strip.url, count: strip.count, index: stripIndexAt(item, localT, details, strip.count), ratio: details.width / details.height };
}
