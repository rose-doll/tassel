import { detachSound } from '../../core/sharedLooks.js';
import { addMedia } from '../../core/projectEdits.js';
import { slider, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { assemblePanel, itemContext, percent, seconds } from './panelContext.js';

const LIMITS = { volume: 1.5, fade: 4 };

export function createSoundPanel(app) {
  const { id, item, change, done, lane } = itemContext(app);
  const control = (label, name, max, format) => slider({
    label, min: 0, max, format, done, read: () => item()?.[name] ?? 0,
    write: (value) => change((it) => ({ ...it, [name]: value }), `sound-${name}`),
  });
  const controls = [
    control('Volume', 'volume', LIMITS.volume, percent),
    toggle({ label: 'Mute', read: () => item()?.muted, write: (muted) => change((it) => ({ ...it, muted })) }),
    control('Fade in', 'fadeIn', LIMITS.fade, seconds), control('Fade out', 'fadeOut', LIMITS.fade, seconds),
  ];
  if (lane() === 'songs') return assemblePanel(app, 'Song volume', controls);

  async function moveSound() {
    const { mediaId } = item();
    const details = app.store.project.media[mediaId];
    if (!details.hasAudio) { app.notices.problem('This video has no sound.'); return; }
    let { peaks } = details;
    try {
      peaks ??= await app.media.soundOutline(mediaId);
    } catch (error) {
      console.error(error);
      app.notices.problem('The sound in this video could not be read, so it cannot be moved.');
      return;
    }
    if (!item()) return;
    const { project, soundId } = detachSound(addMedia(app.store.project, { ...details, peaks }), id);
    app.store.apply(() => project);
    app.session.select(soundId);
    app.notices.say('The sound is now on its own bar, so you can move or trim it separately.');
  }
  return assemblePanel(app, 'Sound', [...controls, {
    node: el('button', { type: 'button', className: 'soft-button', onClick: moveSound }, 'Move sound to its own bar'),
  }]);
}
