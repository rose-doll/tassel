import { pictureIdAt } from '../core/flipbook.js';
import { paintedCard } from './paintedCards.js';

const PAGES_AHEAD = 6;

export function createPictureSources({ media, text, videoFrame }) {
  return (item, localT, frame) => {
    if (item.kind === 'text') return text.source(item, localT, frame);
    if (item.kind === 'video') return videoFrame(item, localT);
    if (item.kind === 'card') {
      const { canvas, stamp } = paintedCard(item.card, frame.width / frame.height);
      return { source: canvas, width: canvas.width, height: canvas.height, stamp };
    }
    const id = pictureIdAt(item, localT);
    if (item.pages) for (let n = 1; n <= PAGES_AHEAD; n += 1) media.pictureOf(pictureIdAt(item, localT + n * item.pages.seconds));
    const picture = media.pictureOf(id);
    return picture && { source: picture, width: picture.naturalWidth, height: picture.naturalHeight, stamp: id };
  };
}
