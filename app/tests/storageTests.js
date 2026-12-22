import { copyOfProject, createProject, newId } from '../src/core/projectModel.js';
import { createSignal } from '../src/state/changeSignal.js';
import { createProjectStore } from '../src/state/projectStore.js';
import { createAutosave } from '../src/storage/autosave.js';
import { fontShelf } from '../src/storage/fontShelf.js';
import { createProjectDatabase, projectDatabase } from '../src/storage/projectDatabase.js';
import { outOfSpace, whilePretending, withOwnStore } from './pretendStore.js';
import { same, test, report } from './testRunner.js';

const ownName = () => `tassel-test-${crypto.randomUUID()}`;
const editWith = (id, media = {}) => ({ ...createProject(id, '9:16'), id, media });
const filesLeft = async (store, ids) => (await Promise.all(ids.map((id) => store.loadMedia(id)))).filter(Boolean).map(({ id }) => id);
const rename = (name) => (project) => ({ ...project, name });

test('files no saved edit lists are freed, listed ones stay', () => {
  const name = ownName();
  const store = createProjectDatabase(name);
  return withOwnStore(name, async () => {
    await store.saveProject(editWith('one', { keep: {} }));
    for (const id of ['keep', 'lost', 'font-mine']) await store.saveMedia({ id });
    await store.deleteUnlistedMedia();
    same(await filesLeft(store, ['keep', 'lost', 'font-mine']), ['keep', 'font-mine']);
  });
});
test('deleting an edit keeps every file while a damaged edit is stored', () => {
  const name = ownName();
  const store = createProjectDatabase(name);
  return withOwnStore(name, async () => {
    const [plain, second] = [editWith('plain', { film: {} }), editWith('second', { song: {} })];
    for (const edit of [plain, second, { id: 'damaged', media: null }]) await store.saveProject(edit);
    for (const id of ['film', 'song']) await store.saveMedia({ id });
    await store.deleteProject(plain);
    same([await store.loadProject('plain'), await filesLeft(store, ['film', 'song'])], [undefined, ['film', 'song']]);
    await store.deleteProject({ id: 'damaged' });
    await store.deleteProject(second);
    same(await filesLeft(store, ['film', 'song']), ['film']);
    await store.deleteUnlistedMedia();
    same(await filesLeft(store, ['film', 'song']), []);
  });
});
test('the store steps aside for a newer version, and opens again after a clean start', async () => {
  const name = ownName();
  const store = createProjectDatabase(name);
  await store.saveProject(editWith('one'));
  await withOwnStore(name, async () => {});
  same(await store.listProjects(), []);
  await store.saveProject(editWith('two'));
  await withOwnStore(name, async () => {
    const newer = await new Promise((resolve, reject) => {
      const request = indexedDB.open(name, 2);
      request.onsuccess = () => resolve(request.result);
      request.onblocked = () => setTimeout(reject, 5000, new Error('blocked'));
      request.onerror = () => reject(request.error);
    });
    const refused = await store.saveProject(editWith('three')).then(() => 'saved', (error) => error.name);
    const kept = await new Promise((resolve) => { newer.transaction('projects').objectStore('projects').getAllKeys().onsuccess = ({ target }) => resolve(target.result); });
    newer.close();
    same([newer.version, refused, kept], [2, 'VersionError', ['two']]);
  });
});
test('new ids are long, and an edit with short old ids still opens', async () => {
  const ids = Array.from({ length: 500 }, newId);
  same([ids.every((id) => /^[0-9a-f]{16}$/.test(id)), new Set(ids).size], [true, 500]);
  const id = crypto.randomUUID().slice(0, 8);
  const old = editWith(id, { [id]: { id } });
  await projectDatabase.saveMedia({ id });
  await projectDatabase.saveProject(old);
  const copy = copyOfProject(await projectDatabase.loadProject(id), []);
  await projectDatabase.deleteProject(old);
  same([copy.id.length, Object.keys(copy.media), await projectDatabase.loadMedia(id)], [16, [id], undefined]);
});
test('one failing listener does not stop the others', () => {
  const signal = createSignal();
  const heard = [];
  signal.subscribe(() => { throw new Error('on purpose'); });
  signal.subscribe((value) => heard.push(value));
  signal.notify('a');
  signal.notify('b');
  same(heard, ['a', 'b']);
});
const savedName = async (id) => (await projectDatabase.loadProject(id))?.name;
test('a change made while leaving is saved too', async () => {
  const project = editWith(`test-${crypto.randomUUID()}`);
  const store = createProjectStore(project);
  const late = ['second', 'third'];
  const autosave = createAutosave(store, () => { if (late.length) store.apply(rename(late.shift())); return null; });
  try {
    same([await autosave.saveFully(), await savedName(project.id), autosave.status], [true, 'third', 'saved']);
    store.apply(rename('last'));
    autosave.stop();
    same(await savedName(project.id), 'last');
  } finally {
    autosave.stop();
    await projectDatabase.deleteProject(project);
  }
});
test('leaving without saving stays possible when the device is full', async () => {
  const project = editWith(`test-${crypto.randomUUID()}`);
  const store = createProjectStore(project);
  const autosave = createAutosave(store, () => null);
  await whilePretending('saveProject', { [project.id]: outOfSpace }, async () => {
    store.apply(rename('lost'));
    same([await autosave.saveFully(), autosave.status], [false, 'unsaved']);
  });
  autosave.stop();
  same(await savedName(project.id), undefined);
});
test('a font can be removed while a damaged edit is stored', async () => {
  const font = await fontShelf.add(new File(['letters'], 'Mine.woff2'));
  const { listProjects } = projectDatabase;
  projectDatabase.listProjects = async () => [...await listProjects(), { id: 'damaged', media: null }];
  try { same(await fontShelf.remove(font.id), []); } finally { projectDatabase.listProjects = listProjects; }
  same(await projectDatabase.loadMedia(font.id), undefined);
});
report();
