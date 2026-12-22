import { FONTS } from '../src/config/fonts.js';
import { lettersApart, quickOptions, searchOptions } from '../src/core/optionSearch.js';
import { withoutUnusedMedia } from '../src/core/projectMedia.js';
import * as model from '../src/core/projectModel.js';
import { fontReady, loadFont, openOwnFont } from '../src/render/fontLoading.js';
import { backUp, restore } from '../src/storage/editBackup.js';
import { fontShelf } from '../src/storage/fontShelf.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
import { same, test, report } from './testRunner.js';

test('search finds names, moods and small spelling slips', () => {
  const ids = (typed) => searchOptions(FONTS, typed).map(({ id }) => id);
  same([ids('gothic')[0], ids('horor').includes('creepy'), ids('typewritter').includes('typewriter'), ids('pixel game').includes('arcade'), ids('zzzz')], ['gothic', true, true, true, []]);
  same([lettersApart('neon', 'noen'), ids('').length === FONTS.length], [1, true]);
});
test('the quick row leads with favourites, then lately used, and always shows the current one', () => {
  const options = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, label: id }));
  const row = (more) => quickOptions(options, { favourites: ['d'], recents: ['c', 'd', 'gone'], current: 'd', ...more }, 3).map(({ id }) => id).join('');
  same([row(), row({ current: 'e' })], ['dca', 'dce']);
});
test('every font in the list has its file', async () => {
  const found = await Promise.all(FONTS.map(async ({ id, css }) => ((await document.fonts.load(css.replace('1px', '20px'), 'Aa')).length ? null : id)));
  same(found.filter(Boolean), []);
});
test('Japanese words load Japanese letters', async () => {
  await loadFont('dela', '\u6843');
  same(document.fonts.check('400 20px "Dela Gothic One"', '\u6843') && [...document.fonts].some((face) => face.family.includes('Dela') && face.status === 'loaded' && face.unicodeRange.length > 200), true);
});
test('a font of her own survives tidying, and a backup carries it', async () => {
  const record = await fontShelf.add(new File([await (await fetch('/fonts/letters-anton-latin.woff2')).blob()], 'My_Own-Font.woff2'));
  await openOwnFont(record.id, record.blob);
  await projectDatabase.deleteUnlistedMedia([record.id]);
  same([record.name, Boolean(await projectDatabase.loadMedia(record.id))], ['My Own Font', true]);
  const text = model.createText('hi', 0);
  const project = { ...model.createProject('own font', '9:16'), layers: [{ ...text, style: { ...text.style, font: record.id } }], media: { [record.id]: { id: record.id, kind: 'font', name: record.name } } };
  same(withoutUnusedMedia(project).unusedIds, []);
  await projectDatabase.saveProject(project);
  const { file } = await backUp([project.id]);
  same(await fontShelf.remove(record.id), ['own font']);
  await projectDatabase.deleteProject(project);
  same(await fontShelf.remove(record.id), []);
  await restore(file);
  const back = await projectDatabase.loadMedia(record.id);
  same([back.name, back.blob.size], ['My Own Font', record.blob.size]);
  await projectDatabase.deleteProject(project);
  await fontShelf.remove(record.id);
});
test('rarer letters are loaded before a font counts as ready', async () => {
  await loadFont('poster', 'Lodz');
  same([fontReady('poster', 'Lodz'), fontReady('poster', '\u0141\u00f3d\u017a')], [true, false]);
  await loadFont('poster', '\u0141\u00f3d\u017a');
  same(fontReady('poster', '\u0141\u00f3d\u017a'), true);
});
report();
