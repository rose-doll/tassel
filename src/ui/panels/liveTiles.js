import { createGallery } from '../../render/galleryRenderer.js';
import { el } from '../elementBuilder.js';
import { stillOf } from './clipStill.js';

export function createLiveTiles(app, moments) {
  const tiles = new WeakMap();
  const waiting = new Set();
  let gallery = null;
  let gone = false;

  const watcher = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) waiting.add(target); else waiting.delete(target);
    if (!gallery) return;
    if (isIntersecting) gallery.show(target, tiles.get(target)); else gallery.hide(target);
  }), { rootMargin: '60px' });

  Promise.all(moments.map(({ item, localT }) => stillOf(app, item, localT))).then((pictures) => {
    if (gone) return;
    const [{ item }] = moments;
    gallery = createGallery(pictures, { covering: item?.kind === 'overlay' ? { ...item.overlay, blend: item.blend } : null });
    waiting.forEach((canvas) => gallery.show(canvas, tiles.get(canvas)));
  }).catch((error) => console.warn('Previews could not be drawn', error));

  return {
    draw(tile) {
      const canvas = el('canvas', { width: 0, height: 0, 'aria-hidden': 'true' });
      tiles.set(canvas, tile);
      watcher.observe(canvas);
      return canvas;
    },
    destroy() {
      gone = true;
      watcher.disconnect();
      gallery?.destroy();
    },
  };
}
