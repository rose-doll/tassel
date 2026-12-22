import { canTidyFiles } from '../src/core/projectCheck.js';
import { createProject } from '../src/core/projectModel.js';
import { packBackup } from '../src/storage/backupFile.js';
import { backUp, restore } from '../src/storage/editBackup.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
import { same, test, report } from './testRunner.js';

const newEdit = (name, extra = {}) => ({ ...createProject(name, '9:16'), id: `test-${crypto.randomUUID()}`, ...extra });
const putAway = (projects) => Promise.all(projects.map((project) => projectDatabase.deleteProject(project)));
const isSaved = async ({ id }) => Boolean(await projectDatabase.loadProject(id));
const failure = (promise) => promise.then(() => 'worked', ({ name, message }) => [name, message.split(' ').slice(0, 4).join(' ')].join(': '));

const { loadProject } = projectDatabase;
const pretend = new Map();
projectDatabase.loadProject = async (id) => pretend.get(id) ?? loadProject(id);
async function whileStored(edits, run) {
  edits.forEach((edit) => pretend.set(edit.id, edit));
  try { return await run(); } finally { edits.forEach(({ id }) => pretend.delete(id)); }
}

const DAMAGED = {
  'no songs': { songs: undefined }, 'no files list': { media: null }, 'an empty file entry': { media: { x: null } }, 'an empty clip': { clips: [null] },
  'no shape': { aspect: undefined }, 'an odd version': { version: 0 },
};
test('damaged edits are left out of a backup and named, and the rest can be opened again', async () => {
  const whole = newEdit('Whole', { media: { [`lost-${crypto.randomUUID()}`]: {} } });
  const damaged = Object.entries(DAMAGED).map(([name, extra]) => newEdit(name, extra));
  const all = [damaged[0], whole, ...damaged.slice(1)];
  const made = await whileStored(all, () => backUp(all.map(({ id }) => id)));
  same(await failure(whileStored(all, () => backUp([damaged[0].id]))), 'BackupProblem: These edits are damaged');
  same([made.leftOut, made.kept, made.missing], [Object.keys(DAMAGED), { [whole.id]: whole.updatedAt }, ['a file']]);
  const { names, leftOut } = await restore(made.file);
  same([names, leftOut, await isSaved(whole)], [['Whole'], [], true]);
  await putAway([whole]);
});
test('files are not tidied away while an edit cannot be read', () => {
  same([[{}], [{ media: null }], [{ media: {}, version: 99 }], [{ media: {} }], []].map(canTidyFiles), [false, false, false, true, true]);
});
test('an edit from a newer Tassel goes into a backup, but is not opened here', async () => {
  const [newer, plain] = [newEdit('Newer', { version: 99 }), newEdit('Plain')];
  const made = await whileStored([newer, plain], () => backUp([newer.id, plain.id]));
  same([made.leftOut, Object.keys(made.kept).length], [[], 2]);
  const { names, leftOut } = await restore(made.file);
  same([names, leftOut], [['Plain'], ['Newer']]);
  await putAway([plain]);
});
test('an edit whose file cannot be read does not count as backed up', async () => {
  const [good, bad, unfit] = ['good', 'bad', 'unfit'].map((name) => `${name}-${crypto.randomUUID()}`);
  const edits = [good, bad, unfit].map((id) => newEdit(id, { media: { [id]: { id, name: id.split('-')[0] } } }));
  const { loadMedia } = projectDatabase;
  const broken = { size: 9, slice: () => ({ arrayBuffer: () => Promise.reject(new Error('gone')) }) };
  projectDatabase.loadMedia = async (id) => {
    if (id === bad) throw new DOMException('lost', 'UnknownError');
    return { [good]: { blob: new Blob(['fine']) }, [unfit]: { blob: broken } }[id] ?? loadMedia(id);
  };
  try {
    const made = await whileStored(edits, () => backUp(edits.map(({ id }) => id)));
    same([made.unreadable, made.missing, Object.keys(made.kept)], [['bad', 'unfit'], [], [edits[0].id]]);
    same(await failure(whileStored(edits, () => backUp([edits[1].id]))), 'Error: No files could be');
  } finally {
    projectDatabase.loadMedia = loadMedia;
  }
});
test('odd names and an empty file on the device do not stop a backup being opened', async () => {
  const id = `test-${crypto.randomUUID()}`;
  const [odd, plain] = [newEdit('x', { name: { toString: 1 }, songs: null }), newEdit('Plain', { media: { [id]: { id, name: 'clip' } } })];
  await projectDatabase.saveMedia({ id, blob: new Blob([]) });
  const result = await restore(packBackup({ projects: [odd, plain], media: [{ id }] }, { [`${id}/blob`]: new Blob(['film']) }));
  same([result.names, result.leftOut, await (await projectDatabase.loadMedia(id)).blob.text()], [['Plain'], ['An edit'], 'film']);
  await putAway([plain]);
});
test('a file holding damaged edits still brings back the good ones', async () => {
  const [first, last] = [newEdit('First'), newEdit('Last')];
  const damaged = Object.entries(DAMAGED).map(([name, extra]) => newEdit(name, extra));
  const { names, leftOut } = await restore(packBackup({ projects: [first, ...damaged, null, last], media: [null] }, {}));
  same([names, leftOut], [['First', 'Last'], [...Object.keys(DAMAGED), 'An edit']]);
  same([await isSaved(first), await isSaved(last), await isSaved(damaged[0])], [true, true, false]);
  await putAway([first, last]);
});
test('opening a backup never replaces a file already on the device', async () => {
  const [id, font] = [`test-${crypto.randomUUID()}`, `font-test-${crypto.randomUUID()}`];
  const mine = newEdit('Mine', { media: { [id]: { id, name: 'photo' }, [font]: { id: font, name: 'letters' } } });
  const other = newEdit('Other', { media: { [id]: { id, name: 'junk' }, [font]: { id: font, name: 'junk' } } });
  try {
    await projectDatabase.saveMedia({ id, blob: new Blob(['her own photo']) });
    await projectDatabase.saveMedia({ id: font, name: 'letters', blob: new Blob(['her own font']) });
    await projectDatabase.saveProject(mine);
    const junk = { [`${id}/blob`]: new Blob(['junk']), [`${font}/blob`]: new Blob(['junk']) };
    await restore(packBackup({ projects: [other], media: [{ id }, { id: font }], choices: {} }, junk));
    const kept = await Promise.all([id, font].map(async (part) => (await projectDatabase.loadMedia(part)).blob.text()));
    same(kept, ['her own photo', 'her own font']);
  } finally {
    await putAway([mine, other]);
    await projectDatabase.deleteMedia(font);
  }
});
test('running out of space partway keeps what came back and names the rest', async () => {
  const file = `test-${crypto.randomUUID()}`;
  const [first, big, last] = ['First', 'Big', 'Last'].map((name) => newEdit(name, name === 'Big' ? { media: { [file]: { id: file, name: 'film' } } } : {}));
  const { saveProject } = projectDatabase;
  projectDatabase.saveProject = (project) => (project.id === big.id ? Promise.reject(new DOMException('full', 'QuotaExceededError')) : saveProject(project));
  const heard = [];
  try {
    const result = await restore(packBackup({ projects: [first, big, last], media: [{ id: file }], choices: { looks: [] } }, { [`${file}/blob`]: new Blob(['film']) }), undefined, (choices) => heard.push(choices));
    same([result, heard.length], [{ names: ['First', 'Last'], leftOut: ['Big'], isFull: true }, 1]);
    same(await projectDatabase.loadMedia(file), undefined);
    same(await failure(restore(packBackup({ projects: [big], media: [] }, {}))), 'QuotaExceededError: full');
  } finally {
    projectDatabase.saveProject = saveProject;
    await putAway([first, big, last]);
  }
});
test('a file with the wrong kind of contents is called damaged', async () => {
  const wrong = [{ projects: 'x' }, { projects: [newEdit('a')], media: 5 }, { projects: [newEdit('b', DAMAGED['no songs'])] }];
  same(await Promise.all(wrong.map((list) => failure(restore(packBackup(list, {}))))), wrong.map(() => 'BackupProblem: This backup is damaged'));
});
test('a film strip or cover that is not a plain picture is dropped', async () => {
  const id = `test-${crypto.randomUUID()}`;
  const edit = newEdit('Strip', { media: { [id]: { id, name: 'clip' } }, cover: 'data:image/png;base64,AA), url(http://example.invalid/x' });
  await restore(packBackup({ projects: [edit], media: [{ id, strip: { url: edit.cover, count: 2 } }] }, { [`${id}/blob`]: new Blob(['film']) }));
  same([(await projectDatabase.loadMedia(id)).strip, (await projectDatabase.loadProject(edit.id)).cover], [null, null]);
  await putAway([edit]);
});
report();
