import { popularFirst } from '../src/core/optionSearch.js';
import { createEffect, createProject, createText } from '../src/core/projectModel.js';
import { upgradeProject } from '../src/core/projectUpgrade.js';
import { bringBackChoices, choicesToBackUp } from '../src/state/choiceBackup.js';
import { backUp, restore } from '../src/storage/editBackup.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
import { createSavedLooks } from '../src/state/savedLooks.js';
import { same, test, report } from './testRunner.js';

const createChoices = () => { let values = {}; return { get values() { return values; }, set(name, value) { values = { ...values, [name]: value }; } }; };

test('looks are saved, numbered and removed', () => {
  const looks = createSavedLooks(createChoices());
  looks.add([createEffect('glow', 0.4), { ...createEffect('duotone', 0.7, '#123456'), onBeat: true }]);
  const second = looks.add([]);
  looks.remove('look-1');
  same([second.label, looks.list().map(({ id }) => id), looks.add([]).label], ['My look 2', ['look-2'], 'My look 3']);
});
test('a saved look keeps strength, beat and colour, but not the old id', () => {
  const look = createSavedLooks(createChoices()).add([{ ...createEffect('duotone', 0.7, '#123456'), onBeat: true }]);
  same(look.effects, [{ type: 'duotone', amount: 0.7, onBeat: true, colour: '#123456' }]);
});
test('popular ones come first and nothing is lost', () => same(popularFirst([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['c', 'missing', 'a']).map(({ id }) => id), ['c', 'a', 'b']));
test('an old edit keeps its renamed look', () => {
  const layer = { ...createText('a', 0), effects: [{ ...createEffect('bofu', 0.3) }] };
  const { project } = upgradeProject({ ...createProject('x', '9:16'), version: 3, layers: [layer] });
  same(project.layers[0].effects.map(({ type, amount }) => [type, amount]), [['greenDusk', 0.3]]);
});
const chosen = (looks, favourites) => {
  const choices = createChoices();
  choices.set('looks', looks);
  choices.set('favourites', favourites);
  return choices;
};
const lookOf = (number, type, amount) => ({ id: `look-${number}`, number, label: `My look ${number}`, effects: [{ type, amount, onBeat: false }] });
test('opening a backup twice adds nothing twice', () => {
  const saved = JSON.parse(JSON.stringify(choicesToBackUp(chosen([lookOf(2, 'glow', 0.4), lookOf(1, 'rain', 0.5)], { effects: ['look-2', 'shake'], fonts: ['anton'] }))));
  const phone = chosen([], {});
  same([bringBackChoices(phone, saved), bringBackChoices(phone, saved)], [true, false]);
  same(choicesToBackUp(phone), { favourites: { effects: ['look-2', 'shake'], fonts: ['anton'] }, looks: saved.looks });
});
test('different looks with one number are both kept, and hearts follow the right one', () => {
  const phone = chosen([lookOf(1, 'glow', 0.4)], { effects: ['shake', 'look-1'], transitions: ['fade'] });
  bringBackChoices(phone, { looks: [lookOf(1, 'rain', 0.5), lookOf(2, 'glow', 0.4)], favourites: { effects: ['look-1', 'shake', 'petals', 'look-9'] } });
  same(phone.values.looks.map(({ label, effects }) => [label, effects[0].type]), [['My look 1', 'glow'], ['My look 2', 'rain']]);
  same(phone.values.favourites, { effects: ['shake', 'look-1', 'look-2', 'petals'], transitions: ['fade'] });
});
test('a damaged or missing list of choices changes nothing', () => {
  const phone = chosen([lookOf(1, 'glow', 0.4)], { effects: ['shake'] });
  const before = JSON.stringify(phone.values);
  const odd = [undefined, null, {}, { looks: 'x', favourites: 5 }, { looks: [null, {}, { effects: [{ type: 'unknown' }] }], favourites: { effects: [null, 4, {}], other: ['a'] } }];
  same([odd.map((saved) => bringBackChoices(phone, saved)), JSON.stringify(phone.values) === before], [[false, false, false, false, false], true]);
});
test('a favourite font of her own travels with a full backup, but not with a single edit', async () => {
  const font = `font-test-${crypto.randomUUID()}`;
  const project = { ...createProject('fonts', '9:16'), id: `test-${crypto.randomUUID()}` };
  const choices = { favourites: { fonts: [font] }, looks: [] };
  try {
    await projectDatabase.saveMedia({ id: font, name: 'Mine', blob: new Blob(['letters']), addedAt: 1 });
    await projectDatabase.saveProject(project);
    const [all, single] = await Promise.all([backUp([project.id], choices), backUp([project.id])]);
    await projectDatabase.deleteMedia(font);
    await projectDatabase.deleteProject(project);
    const heard = [];
    await restore(single.file, undefined, (saved) => heard.push(saved));
    same([heard, await projectDatabase.loadMedia(font)], [[], undefined]);
    await projectDatabase.deleteProject(project);
    await restore(all.file, undefined, (saved) => heard.push(saved));
    const back = await projectDatabase.loadMedia(font);
    same([heard, back.name, await back.blob.text()], [[choices], 'Mine', 'letters']);
  } finally {
    await projectDatabase.deleteProject(project);
    await projectDatabase.deleteMedia(font);
  }
});
test('a heart stays on the look it was on when two looks are the same', () => {
  const phone = chosen([lookOf(1, 'glow', 0.4), lookOf(2, 'glow', 0.4)], { effects: ['look-2'] });
  same([bringBackChoices(phone, JSON.parse(JSON.stringify(choicesToBackUp(phone)))), phone.values.favourites], [false, { effects: ['look-2'] }]);
});
test('the strength of a look from a backup always ends up between none and full', () => {
  const phone = chosen([], {});
  bringBackChoices(phone, { looks: [5, -1, null, '0.5', 0.4].map((amount, i) => ({ ...lookOf(i + 1, 'glow', amount), effects: [{ type: 'glow', amount, onBeat: i === 0 }, { type: 'shake', amount: i / 10 }] })) });
  same(phone.values.looks.map(({ effects }) => effects[0].amount), [1, 0, 0, 0, 0.4]);
});
test('odd numbers and colours in a backup are made safe', () => {
  const phone = chosen([], {});
  const odd = { ...lookOf(1e308, 'duotone', 0.5), effects: [{ type: 'duotone', amount: 0.5, colour: ['#ffffff'] }] };
  bringBackChoices(phone, { looks: [odd, lookOf(9007199254740992, 'rain', 0.5)] });
  same(phone.values.looks.map(({ number, effects }) => [number, 'colour' in effects[0]]), [[1, false], [2, false]]);
  same(createSavedLooks(phone).add([createEffect('glow', 0.5)]).number, 3);
});
report();
