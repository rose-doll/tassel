import { openContext } from '../src/render/glToolkit.js';
import { createPassLibrary } from '../src/render/passLibrary.js';
import { loadTransitions } from '../src/render/transitionCollection.js';
import { APP_FONT, CREDITS, fontLicence } from '../src/config/credits.js';
import { FONTS } from '../src/config/fonts.js';
import { same, test, report } from './testRunner.js';

const PARTS = 8;
const MOST = 40;
const query = new URLSearchParams(location.search);
const part = Number(query.get('part') ?? new Date().getMinutes()) % PARTS;
const { transitions } = await loadTransitions();
const passes = createPassLibrary(openContext(document.createElement('canvas')), { most: MOST });
const half = query.has('half') ? Number(query.get('half')) : null;
const isWanted = (i) => (query.has('all') ? half === null || i % 2 === half : i % PARTS === part);
transitions.filter((_, i) => isWanted(i)).forEach(({ id }) => test(`collection ${id} compiles`, () => passes.transition(id)));
test('every licence that is linked is there', async () => {
  const wanted = [...CREDITS.flatMap(({ licences }) => licences.map(({ href }) => href)), fontLicence(APP_FONT), ...new Set(FONTS.map(({ css }) => fontLicence(/"([^"]+)"/.exec(css)[1])))];
  const missing = [];
  for (const href of wanted) if (!(await fetch(href)).ok) missing.push(href);
  same([wanted.length > 50, missing], [true, []]);
});
report();
