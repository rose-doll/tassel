import { popularFirst } from '../src/core/optionSearch.js';
import { createEffect, createProject, createText } from '../src/core/projectModel.js';
import { upgradeProject } from '../src/core/projectUpgrade.js';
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
report();
