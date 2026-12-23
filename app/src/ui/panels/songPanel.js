import { panelFrame } from '../controls.js';
import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';

export function createSongPanel({ store, session }, { addSong }) {
  const way = (shape, label, about, onClick, extra = {}) => el('button', { type: 'button', className: 'song-way', onClick, ...extra },
    icon(shape), el('span', {}, el('strong', {}, label), el('small', {}, about)));
  const beat = el('small', {});
  const tapped = way('beat', 'Tap a beat', '', () => session.openPanel('tapBeat'), { 'data-sound': 'open' });
  tapped.querySelector('small').replaceWith(beat);
  const refresh = () => { beat.textContent = store.project.tappedBeat ? 'Change the beat you tapped' : 'For a song you will add later in another app'; };
  refresh();
  return {
    node: panelFrame({ title: 'Song', onClose: session.closePanel, body: [el('div', { className: 'stack' },
      way('music', 'My songs', 'A song or video saved on this device', addSong), tapped)] }),
    refresh,
  };
}
