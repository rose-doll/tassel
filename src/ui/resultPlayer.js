import { clockText } from '../core/clockText.js';
import { slider } from './controls.js';
import { el } from './elementBuilder.js';
import { icon } from './icons.js';

export function createResultPlayer(src, { poster, shape }) {
  const video = el('video', { src, poster, style: { aspectRatio: `${shape.width} / ${shape.height}` }, playsinline: true, loop: true, preload: 'auto' });
  const badge = el('span', { className: 'result-badge' }, icon('play'));
  const face = el('button', { type: 'button', className: 'result-face', 'aria-label': 'Play your video' }, video, badge);
  const length = () => (Number.isFinite(video.duration) ? video.duration : 0);
  const scrub = slider({
    label: 'Moment', min: 0, max: 1, step: 0.001, format: (part) => clockText(part * length()),
    read: () => (length() ? video.currentTime / length() : 0),
    write: (part) => { video.currentTime = part * length(); },
  });
  const refresh = () => {
    face.classList.toggle('playing', !video.paused);
    face.setAttribute('aria-label', video.paused ? 'Play your video' : 'Pause your video');
    scrub.refresh();
  };
  face.addEventListener('click', () => { if (video.paused) video.play().catch(() => {}); else video.pause(); });
  ['play', 'pause', 'timeupdate', 'loadedmetadata', 'seeked'].forEach((name) => video.addEventListener(name, refresh));
  return {
    node: el('div', { className: 'result' }, face, scrub.node),
    destroy() {
      video.pause();
      video.removeAttribute('src');
      video.load();
    },
  };
}
