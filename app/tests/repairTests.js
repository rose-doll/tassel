import { createProject } from '../src/core/projectModel.js';
import { isBlankStrip, plainStrip } from '../src/media/filmStrip.js';
import { createMediaLibrary } from '../src/media/mediaLibrary.js';
import { packBackup } from '../src/storage/backupFile.js';
import { backUp, restore } from '../src/storage/editBackup.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
import { brokenBlob, lostRecord, outOfSpace, whilePretending, whileStored } from './pretendStore.js';
import { same, test, report } from './testRunner.js';

const editWith = (name, ids = []) => ({ ...createProject(name, '9:16'), id: `test-${crypto.randomUUID()}`, media: Object.fromEntries(ids.map((id) => [id, { id, name }])) });
const fileId = (start = 'test-') => `${start}${crypto.randomUUID()}`;
const textOf = async (id, part = 'blob') => (await projectDatabase.loadMedia(id))?.[part]?.text();
const holding = (ids, text) => Object.fromEntries(ids.map((id) => [`${id}/blob`, new Blob([text])]));
const putAway = (projects) => Promise.all(projects.map((project) => projectDatabase.deleteProject(project)));

test('a clip saved with black small pictures gets real ones when its edit opens, and its file is left alone', async () => {
  const answer = await fetch('./tests/media/a.mp4');
  if (!answer.ok) return;
  const id = fileId();
  const details = { id, kind: 'video', name: 'a', width: 1280, height: 720, duration: 3 };
  const project = { ...editWith('Black clips'), media: { [id]: details } };
  await projectDatabase.saveMedia({ id, blob: await answer.blob(), strip: plainStrip(details), audioBlob: null });
  await projectDatabase.saveProject(project);
  const library = createMediaLibrary();
  try {
    await library.open(project);
    const told = [];
    library.onStripMended((mended) => told.push(mended));
    const before = await isBlankStrip(library.stripOf(id));
    await library.mendStrips(project);
    same([before, await isBlankStrip(library.stripOf(id)), told], [true, false, [id]]);
    same(await isBlankStrip((await projectDatabase.loadMedia(id)).strip), true);
  } finally {
    library.destroy();
    await putAway([project]);
  }
});
test('opening a backup repairs files that can no longer be read, and leaves readable ones', async () => {
  const [lost, unfit, silent, fine] = Array.from({ length: 4 }, () => fileId());
  const ids = [lost, unfit, silent, fine];
  const edit = editWith('Repaired', ids);
  try {
    for (const id of ids) await projectDatabase.saveMedia({ id, blob: new Blob(['old']) });
    await whilePretending('loadMedia', {
      [lost]: lostRecord, [unfit]: async () => ({ blob: brokenBlob }), [silent]: async () => ({ blob: new Blob(['old']), audioBlob: brokenBlob }),
    }, () => restore(packBackup({ projects: [edit], media: ids.map((id) => ({ id, soundIsFile: true })) }, holding(ids, 'film'))));
    same([await Promise.all(ids.map((id) => textOf(id))), await textOf(silent, 'audioBlob')], [['film', 'film', 'film', 'old'], 'film']);
  } finally {
    await putAway([edit]);
  }
});
test('a repaired file stays when the edit itself does not fit', async () => {
  const [broken, absent] = [fileId(), fileId()];
  const edit = editWith('Big', [broken, absent]);
  await projectDatabase.saveMedia({ id: broken, blob: new Blob([]) });
  const failed = await whilePretending('saveProject', { [edit.id]: outOfSpace },
    () => restore(packBackup({ projects: [edit], media: [{ id: broken }, { id: absent }] }, holding([broken, absent], 'film'))).catch(({ name }) => name));
  same([failed, await textOf(broken), await textOf(absent)], ['QuotaExceededError', 'film', undefined]);
  await projectDatabase.deleteMedia(broken);
});
test('an empty copy in a backup never replaces what is on the device', async () => {
  const id = fileId();
  const edit = editWith('Empty', [id]);
  await projectDatabase.saveMedia({ id, blob: new Blob(['old']) });
  await whilePretending('loadMedia', { [id]: lostRecord }, () => restore(packBackup({ projects: [edit], media: [{ id }] }, holding([id], ''))));
  same(await textOf(id), 'old');
  await putAway([edit]);
});
test('empty and unreadable fonts of her own are repaired, also when they are only favourites', async () => {
  const [empty, lost, fine] = Array.from({ length: 3 }, () => fileId('font-test-'));
  const fonts = [empty, lost, fine];
  const plain = editWith('Plain');
  try {
    await projectDatabase.saveMedia({ id: empty, blob: new Blob([]) });
    for (const id of [lost, fine]) await projectDatabase.saveMedia({ id, blob: new Blob(['old']) });
    const file = packBackup({ projects: [plain], media: fonts.map((id) => ({ id, name: 'Mine' })), choices: { favourites: { fonts } } }, holding(fonts, 'letters'));
    await whilePretending('loadMedia', { [lost]: lostRecord }, () => restore(file));
    same(await Promise.all(fonts.map((id) => textOf(id))), ['letters', 'letters', 'old']);
  } finally {
    await putAway([plain]);
    await Promise.all(fonts.map(projectDatabase.deleteMedia));
  }
});
test('an empty file on the device is named, and its edit does not count as backed up', async () => {
  const id = fileId();
  const [bad, plain] = [editWith('Hollow', [id]), editWith('Plain')];
  await projectDatabase.saveMedia({ id, blob: new Blob([]) });
  try {
    const made = await whileStored([bad, plain], () => backUp([bad.id, plain.id]));
    same([made.unreadable, made.missing, Object.keys(made.kept)], [['Hollow'], [], [plain.id]]);
    same(await whileStored([bad], () => backUp([bad.id])).catch(({ message }) => message), 'No files could be read');
  } finally {
    await projectDatabase.deleteMedia(id);
  }
});
test('two windows opening one backup on a full device both end up right', async () => {
  const id = fileId();
  const [first, second] = [editWith('First', [id]), editWith('Second', [id])];
  const packed = (edit) => packBackup({ projects: [edit], media: [{ id }] }, holding([id], 'film'));
  let firstDone;
  let firstSaves;
  const firstIsSaving = new Promise((resolve) => { firstSaves = resolve; });
  const waits = [];
  try {
    await whilePretending('saveProject', {
      [first.id]: () => new Promise((resolve, reject) => { firstSaves(); setTimeout(() => reject(new DOMException('full', 'QuotaExceededError')), 300); }),
      [second.id]: async (edit, save) => { await firstDone; return save(edit); },
    }, async () => {
      firstDone = restore(packed(first)).catch(({ name }) => name);
      await firstIsSaving;
      const secondDone = restore(packed(second), undefined, undefined, () => waits.push('waited'));
      same([await firstDone, (await secondDone).names, waits], ['QuotaExceededError', ['Second'], ['waited']]);
    });
    same(await textOf(id), 'film');
  } finally {
    await putAway([first, second]);
  }
});
report();
