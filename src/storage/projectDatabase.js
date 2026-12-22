import { isOwnFont } from '../core/projectMedia.js';
import { PROJECT_VERSION } from '../core/projectUpgrade.js';

const NEARLY_FULL = 0.85;
const DB = { name: 'tassel', version: 1 };
let opening = null;
let connection = null;

const settle = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

function forgetConnection() {
  opening = null;
  connection = null;
}

const DROPPED = new Set(['InvalidStateError', 'UnknownError']);

async function sturdily(task) {
  try {
    return await task();
  } catch (error) {
    if (!DROPPED.has(error?.name)) throw error;
    forgetConnection();
    return task();
  }
}

function open() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB.name, DB.version);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' });
      request.result.createObjectStore('media', { keyPath: 'id' });
    };
    request.onsuccess = () => {
      connection = request.result;
      connection.onclose = forgetConnection;
      resolve(request.result);
    };
    request.onerror = () => { opening = null; reject(request.error); };
  });
  return opening;
}

const read = (name, ask) => sturdily(async () => settle(ask((await open()).transaction(name, 'readonly').objectStore(name))));

function writeThrough(database, names, run, more) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(names, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Could not save'));
    run(...names.map((name) => transaction.objectStore(name)));
    if (!more) transaction.commit?.();
  });
}

const write = (names, run, more = false) => sturdily(() => (connection ? writeThrough(connection, names, run, more)
  : open().then((database) => writeThrough(database, names, run, more))));

function deleteUnlisted(projects, media, ids) {
  projects.getAll().onsuccess = ({ target: { result: saved } }) => {
    if (saved.some(({ version = 1 }) => version > PROJECT_VERSION)) return;
    const listed = new Set(saved.flatMap((project) => Object.keys(project.media)));
    const clear = (found) => found.filter((id) => !listed.has(id) && !isOwnFont(id)).forEach((id) => media.delete(id));
    if (ids) clear(ids); else media.getAllKeys().onsuccess = ({ target }) => clear(target.result);
  };
}

export const projectDatabase = {
  async listProjects() {
    const all = await read('projects', (source) => source.getAll());
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },
  saveProject: (project) => write(['projects'], (target) => target.put(project)),
  loadProject: (id) => read('projects', (source) => source.get(id)),
  deleteProject: (project) => write(['projects', 'media'], (projects, media) => {
    projects.delete(project.id);
    deleteUnlisted(projects, media, Object.keys(project.media));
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
};
