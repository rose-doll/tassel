import { APP } from '../config/appConfig.js';
import { REST_POSE } from './keyframes.js';
import { PROJECT_VERSION } from './projectUpgrade.js';
import { OVERLAY_DEFAULTS } from '../config/overlays.js';
import { usualFraming } from './usualFraming.js';
import { DEFAULT_TEXT_STYLE } from '../config/textStyles.js';

const ID_LENGTH = 16;
export const newId = () => crypto.randomUUID().replaceAll('-', '').slice(0, ID_LENGTH);

export const createProject = (name, aspect) => ({
  version: PROJECT_VERSION, id: newId(), name, aspect, updatedAt: Date.now(), media: {}, clips: [], layers: [], songs: [],
  lyrics: { draft: '', lastLineId: null }, tappedBeat: null,
});

export function copyOfProject(project, takenNames) {
  const base = `${project.name.replace(/ copy( \d+)?$/, '').slice(0, 50)} copy`;
  let name = base;
  for (let n = 2; takenNames.includes(name); n += 1) name = `${base} ${n}`;
  return { ...project, id: newId(), name, updatedAt: Date.now() };
}

const createItem = (kind, extra) => ({
  id: newId(), kind, mediaId: null, duration: APP.defaultStillSeconds, trimStart: 0, speed: 1, ramp: null,
  volume: 1, muted: false, fadeIn: 0, fadeOut: 0, pose: REST_POSE, pivot: [0.5, 0.5], flipped: false, keys: {}, move: null, repeat: null, dance: null, pages: null, crop: null, link: null, effects: [], blend: 'normal', motionBlur: 0, ...extra,
});

const lengthOf = (media) => (media.kind === 'image' ? APP.defaultStillSeconds : media.duration);

export const createClip = (media, frameRatio) => createItem(media.kind, {
  mediaId: media.id, duration: lengthOf(media), transition: null, ...usualFraming(media, frameRatio),
});

export const createLayer = (media, start) => createItem(media.kind, {
  mediaId: media.id, duration: lengthOf(media), start, framing: 'fit', mirrorEdges: false,
  pose: { ...REST_POSE, scale: [0.6] },
});

export const createCard = (card) => createItem('card', { card, framing: 'fill', mirrorEdges: true, transition: null });

export const createOverlay = ({ id, colour, blend }, start) => createItem('overlay', {
  overlay: { id, colour, amount: OVERLAY_DEFAULTS.amount, speed: 1, offset: 0, onBeat: false }, start, duration: OVERLAY_DEFAULTS.seconds, framing: 'fill', mirrorEdges: false, blend,
});

export const createText = (text, start) => createItem('text', {
  text, start, style: DEFAULT_TEXT_STYLE, letterMotion: 'none', letterExit: 'none', wordColours: {}, framing: 'natural', mirrorEdges: false,
});

export const createSong = (media, start) => ({
  id: newId(), kind: 'song', mediaId: media.id, start, duration: media.duration, trimStart: 0,
  speed: 1, ramp: null, volume: 1, muted: false, fadeIn: 0, fadeOut: 0, followed: true,
});

export const createEffect = (type, amount, colour) => ({ id: newId(), type, amount, onBeat: false, ...(colour ? { colour } : {}) });
