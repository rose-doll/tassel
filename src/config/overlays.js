import { ANIME } from './overlays/anime.js';
import { FILM } from './overlays/film.js';
import { FRAMES } from './overlays/frames.js';
import { LIGHT } from './overlays/light.js';
import { PARTY } from './overlays/party.js';
import { SPARKLE } from './overlays/sparkle.js';
import { WEATHER } from './overlays/weather.js';

export const OVERLAY_GROUPS = [
  { id: 'anime', label: 'Anime' }, { id: 'light', label: 'Light' }, { id: 'film', label: 'Film' }, { id: 'sparkle', label: 'Sparkle' },
  { id: 'weather', label: 'Weather' }, { id: 'frames', label: 'Frames' }, { id: 'party', label: 'Party' },
];
export const POPULAR_OVERLAYS = ['warmLeak', 'filmDust', 'focusLines', 'sparkleStars', 'viewfinder', 'sakura', 'softBokeh', 'filmGrain', 'glitterFall', 'electricity', 'softSnow', 'aura', 'floatingHearts', 'butterflies', 'tornPaper', 'leakSweep', 'filmBurn', 'oldTv', 'embers'];
export const OVERLAY_LIST = [...ANIME, ...LIGHT, ...FILM, ...SPARKLE, ...WEATHER, ...FRAMES, ...PARTY].map((overlay) => ({ blend: 'normal', ...overlay }));
export const OVERLAY_DEFAULTS = { amount: 0.5, seconds: 3 };
export const PLAIN_OVERLAY_COLOUR = '#ffffff';

const byId = new Map(OVERLAY_LIST.map((overlay) => [overlay.id, overlay]));
export const findOverlay = (id) => byId.get(id) ?? null;
