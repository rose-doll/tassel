import { APP_FONT, CREDITS, FONT_LICENCES, OWN_WORK, fontLicence } from '../config/credits.js';
import { FONTS } from '../config/fonts.js';
import { loadTransitions } from '../render/transitionCollection.js';
import { iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { closeSoftly } from './motion.js';

const link = (label, href) => el('a', { href, target: '_blank', rel: 'noreferrer' }, label);
const familyOf = ({ css }) => /"([^"]+)"/.exec(css)[1];
const inOrder = (names) => [...new Set(names)].sort((a, b) => a.localeCompare(b));

export function openCredits() {
  const people = el('p', { className: 'hint' });
  const parts = CREDITS.map(({ id, name, site, licences }) => el('section', {},
    el('div', { className: 'credit-line' }, link(name, site), el('span', { className: 'credit-links' }, licences.map(({ label, href }) => link(label, href)))),
    id === 'transitions' ? el('details', {}, el('summary', {}, 'Authors'), people) : null));
  const families = inOrder([APP_FONT, ...FONTS.map(familyOf)]);
  const fonts = FONT_LICENCES.map(({ label, covers }) => el('section', {}, el('h3', {}, label),
    el('p', { className: 'credit-links' }, families.filter(covers).map((family) => link(family, fontLicence(family))))));
  const dialog = el('dialog', { className: 'save-dialog credits', 'aria-label': 'Licences' }, el('div', { className: 'save-body' },
    el('header', {}, el('h2', {}, 'Licences'), iconButton('check', 'Done', () => closeSoftly(dialog), { 'data-sound': 'close' })),
    parts, fonts, el('p', {}, OWN_WORK)));
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeSoftly(dialog); });
  dialog.addEventListener('close', () => dialog.remove());
  loadTransitions().then(({ transitions }) => { people.textContent = inOrder(transitions.map(({ author }) => author)).join(', '); })
    .catch((error) => console.warn('The names did not load', error));
  showDialog(dialog);
  document.activeElement?.blur();
}
