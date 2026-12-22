import { isOwnFont } from '../core/projectMedia.js';
import { canTidyFiles } from '../core/projectCheck.js';
import { createDatabaseConnection } from './databaseConnection.js';

const NEARLY_FULL = 0.85;
const DB = { name: 'tassel', version: 1, stores: ['projects', 'media'] };

function deleteUnlisted(projects, media, ids) {
  projects.getAll().onsuccess = ({ target: { result: saved } }) => {
    if (!canTidyFiles(saved)) return;
    const listed = new Set(saved.flatMap((project) => Object.keys(project.media)));
    const clear = (found) => found.filter((id) => !listed.has(id) && !isOwnFont(id)).forEach((id) => media.delete(id));
    if (ids) clear(ids); else media.getAllKeys().onsuccess = ({ target }) => clear(target.result);
  };
}

const storeThrough = ({ read, write }) => ({
  async listProjects() {
    const all = await read('projects', (source) => source.getAll());
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },
  saveProject: (project) => write(['projects'], (target) => target.put(project)),
  loadProject: (id) => read('projects', (source) => source.get(id)),
  deleteProject: (project) => write(['projects', 'media'], (projects, media) => {
    projects.delete(project.id);
    deleteUnlisted(projects, media, Object.keys(project.media ?? {}));
  }, true),
  deleteUnlistedMedia: (ids = null) => write(['projects', 'media'], (projects, media) => deleteUnlisted(projects, media, ids), true),
  saveMedia: (record) => write(['media'], (target) => target.put(record)),
  listMedia: (start) => read('media', (source) => source.getAll(IDBKeyRange.bound(start, `${start}\uffff`))),
  deleteMedia: (id) => write(['media'], (target) => target.delete(id)),
  loadMedia: (id) => read('media', (source) => source.get(id)),
  async spaceIsLow() {
    const { usage = 0, quota = 0 } = await navigator.storage?.estimate?.().catch(() => ({})) ?? {};
    return quota > 0 && usage / quota > NEARLY_FULL;
  },
  keepSafe: () => navigator.storage?.persist?.().catch(() => false),
});

export const createProjectDatabase = (name) => storeThrough(createDatabaseConnection({ ...DB, name }));
export const projectDatabase = createProjectDatabase(DB.name);
