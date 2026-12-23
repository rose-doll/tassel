import { stripIndexAt } from '../core/timelineMath.js';

export function createFilmStills(media, onReady) {
  const strips = new Map();
  const canvas = document.createElement('canvas');

  function stripImage(id, strip) {
    if (strips.get(id)?.strip !== strip) {
      const image = new Image();
      const entry = { strip, image, ready: false };
      strips.set(id, entry);
      image.src = strip.url;
      image.decode().then(() => { entry.ready = true; onReady(); }).catch(() => {});
    }
    return strips.get(id);
  }

  return {
    prepare(mediaId) {
      const strip = media.stripOf(mediaId);
      if (strip) stripImage(mediaId, strip);
    },
    of(item, localT, details) {
      const strip = media.stripOf(item.mediaId);
      if (!strip || !details) return null;
      const { image, ready } = stripImage(item.mediaId, strip);
      if (!ready) return null;
      const width = image.naturalWidth / strip.count;
      const index = stripIndexAt(item, localT, details, strip.count);
      canvas.width = width;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, index * width, 0, width, canvas.height, 0, 0, width, canvas.height);
      return { source: canvas, width: details.width, height: details.height, standIn: true };
    },
    destroy() {
      strips.clear();
      canvas.width = 0;
    },
  };
}
