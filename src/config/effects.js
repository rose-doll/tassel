import { COLOUR } from './effects/colour.js';
import { CUTOUT_TRIMS } from './effects/cutoutTrims.js';
import { DRAWINGS } from './effects/drawings.js';
import { FILTERS } from './effects/filters.js';
import { GRADES } from './effects/grades.js';
import { HITS } from './effects/hits.js';
import { IMPACTS } from './effects/impacts.js';
import { LENSES } from './effects/lenses.js';
import { LOOKS } from './effects/looks.js';
import { MOVES } from './effects/moves.js';
import { STYLES } from './effects/styles.js';

export const EFFECT_GROUPS = [
  { id: 'hits', label: 'Hits', onBeat: true },
  { id: 'looks', label: 'Looks', shared: true },
  { id: 'filters', label: 'Filters' },
  { id: 'art', label: 'For drawings' },
  { id: 'colour', label: 'Colour', shared: true, sliders: true },
];

export const POPULAR_EFFECTS = ['filmJump', 'lightLeak', 'pendulum', 'edges', 'wobble', 'shake', 'glow', 'zoomHit', 'split', 'petals', 'flash', 'glitch', 'colourOutline', 'quake', 'heartbeat', 'glowLines', 'swing3d', 'brokenGlass', 'celShade', 'neonOutline', 'echoZoom'];

const fadingIn = (effects) => effects.map((effect) => ({ ...effect, fadesIn: true }));
export const EFFECTS = [...HITS, ...fadingIn([...MOVES, ...IMPACTS]), ...LOOKS, ...fadingIn([...LENSES, ...STYLES]), ...FILTERS, ...GRADES, ...DRAWINGS, ...fadingIn(CUTOUT_TRIMS), ...COLOUR];

export const NEUTRAL = 0.5;
export const SHARED_EFFECTS = new Set(EFFECTS
  .filter((effect) => EFFECT_GROUPS.find((group) => group.id === effect.group).shared).map((effect) => effect.id));

const BY_ID = new Map(EFFECTS.map((effect) => [effect.id, effect]));
export const CUTTING_EFFECTS = new Set(['cutWhite', 'cutGreen', 'cutColour']);

export const FILTER_FAMILIES = [
  { id: 'everyday', label: 'Everyday' }, { id: 'anime', label: 'Anime' }, { id: 'film', label: 'Film' }, { id: 'warm', label: 'Warm' }, { id: 'cool', label: 'Cool' },
  { id: 'soft', label: 'Soft' }, { id: 'night', label: 'Night' }, { id: 'bold', label: 'Bold' }, { id: 'ink', label: 'Black and white' }, { id: 'oneColour', label: 'One colour' },
];
export const POPULAR_FILTERS = ['clear', 'tealOrange', 'blueSkies', 'cinema', 'golden', 'nineties', 'cherryBlossom', 'battle', 'strongBlack', 'moonlight', 'purpleNight', 'pastel', 'crimson', 'instant', 'afterSchool', 'cityLights', 'onlyRed', 'candy'];
export const FILTER_LIST = [...GRADES, ...FILTERS].map((filter) => ({ ...filter, group: filter.family }));
export const FILTER_TYPES = new Set(FILTER_LIST.map(({ id }) => id));

export const findEffect = (id) => BY_ID.get(id);
