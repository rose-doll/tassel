import { PROJECT_VERSION, upgradeProject } from './projectUpgrade.js';

const LANES = ['clips', 'layers', 'songs'];
const PICTURE = /^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/;
const isThing = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isWhole = (saved) => isThing(saved) && isThing(saved.media) && Boolean(saved.id) && typeof saved.aspect === 'string'
  && Object.values(saved.media).every(isThing) && LANES.every((lane) => Array.isArray(saved[lane]) && saved[lane].every(isThing));

export const isPicture = (url) => typeof url === 'string' && PICTURE.test(url);
export const nameOf = (saved) => (typeof saved?.name === 'string' ? saved.name.slice(0, 60) : 'An edit');

export const canTidyFiles = (projects) => projects.every(({ version = 1, media }) => version <= PROJECT_VERSION && isThing(media));

export function checkProject(saved) {
  if (saved?.version > PROJECT_VERSION) return { problem: 'newer' };
  if (!isWhole(saved)) return { problem: 'damaged' };
  try {
    return { project: upgradeProject(saved).project };
  } catch {
    return { problem: 'damaged' };
  }
}
