import { CREDITS, FONT_CREDIT, OWN_WORK, fontLicence } from '../config/credits.js';
import { FONTS } from '../config/fonts.js';
import { loadTransitions } from '../render/transitionCollection.js';
import { iconButton } from './controls.js';
import { el } from './elementBuilder.js';
import { closeSoftly } from './motion.js';

const link = (label, href) => el('a', { href, target: '_blank', rel: 'noreferrer' }, label);
const familyOf = ({ css }) => /"([^"]+)"/.exec(css)[1];
const inOrder = (names) => [...new Set(names)].sort((a, b) => a.localeCompare(b));

export function openCredits() {
  const people = el('p', { className: 'hint' });
  const parts = CREDITS.map(({ title, by, about, site, files }, i) => el('section', {}, el('h3', {}, title), el('p', {}, link(by, site)), el('p', { className: 'hint' }, about),
    i === 0 ? people : null, el('p', { className: 'credit-links' }, files.map(([label, href]) => link(label, href)))));
  const fonts = el('section', {}, el('h3', {}, 'Fonts'), el('p', { className: 'hint' }, FONT_CREDIT),
    el('p', { className: 'credit-links' }, inOrder(FONTS.map(familyOf)).map((family) => link(family, fontLicence(family)))));
  const dialog = el('dialog', { className: 'save-dialog credits', 'aria-label': 'Credits and licences' }, el('div', { className: 'save-body' },
    el('header', {}, el('h2', {}, 'Credits and licences'), iconButton('check', 'Done', () => closeSoftly(dialog), { 'data-sound': 'close' })),
    el('p', {}, 'Tassel uses these with thanks.'), parts, fonts, el('p', { className: 'hint' }, OWN_WORK)));
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeSoftly(dialog); });
  dialog.addEventListener('close', () => dialog.remove());
  loadTransitions().then(({ transitions }) => { people.textContent = `Made by ${inOrder(transitions.map(({ author }) => author)).join(', ')}.`; })
    .catch((error) => console.warn('The names did not load', error));
  document.body.append(dialog);
  dialog.showModal();
  document.activeElement?.blur();
}
