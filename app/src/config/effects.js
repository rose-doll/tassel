import { COLOUR } from './effects/colour.js';
import { DRAWINGS } from './effects/drawings.js';
import { FILTERS } from './effects/filters.js';
import { HITS } from './effects/hits.js';
import { LOOKS } from './effects/looks.js';

export const EFFECT_GROUPS = [
  { id: 'hits', label: 'Hits', onBeat: true },
  { id: 'looks', label: 'Looks', shared: true },
  { id: 'filters', label: 'Filters', shared: true },
  { id: 'art', label: 'For drawings' },
  { id: 'colour', label: 'Colour', shared: true, sliders: true },
];

export const POPULAR_EFFECTS = ['jumpyFilm', 'lightLeak', 'pendulum', 'edges', 'shake', 'glow', 'zoomHit', 'split', 'petals', 'flash', 'glitch', 'colourOutline'];

export const EFFECTS = [...HITS, ...LOOKS, ...FILTERS, ...DRAWINGS, ...COLOUR];

export const NEUTRAL = 0.5;
export const SHARED_EFFECTS = new Set(EFFECTS
  .filter((effect) => EFFECT_GROUPS.find((group) => group.id === effect.group).shared).map((effect) => effect.id));

const BY_ID = new Map(EFFECTS.map((effect) => [effect.id, effect]));
export const CUTTING_EFFECTS = new Set(['cutWhite', 'cutGreen', 'cutColour']);

export const findEffect = (id) => BY_ID.get(id);
