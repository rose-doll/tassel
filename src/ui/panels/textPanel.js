import { LETTER_EXITS, LETTER_MOTIONS, TEXT_COLORS, TEXT_DECORATIONS } from '../../config/textStyles.js';
import { shareTextPlace, shareTextStyle } from '../../core/sharedLooks.js';
import { carryWordColours } from '../../core/wordColours.js';
import { chips, panelFrame, slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { createFontChooser } from './fontChooser.js';
import { movingLabel } from './movingLabel.js';
import { itemContext, percent } from './panelContext.js';
import { swatchRow } from './swatchRow.js';
import { createWordPicker } from './wordPicker.js';

const LETTER_PREVIEW_SECONDS = 3;
const EXIT_PREVIEW_SECONDS = 2;
const TABS = [{ id: 'font', label: 'Font' }, { id: 'colour', label: 'Colour' }, { id: 'letters', label: 'Animate' }];

export function createTextPanel(app) {
  const { id, item, localT, change, done, playItem, playEnd } = itemContext(app);
  const restyle = (patch, step) => change((it) => ({ ...it, style: { ...it.style, ...patch } }), step);
  const words = el('textarea', { rows: 2, maxlength: 500, 'aria-label': 'Text', value: item().text });
  words.addEventListener('input', () => change((it) => ({ ...it, text: words.value, wordColours: carryWordColours(it.text, words.value, it.wordColours) }), 'words'));
  words.addEventListener('blur', done);
  words.addEventListener('focus', () => { if (item().text === 'Your text') words.select(); });

  const fonts = createFontChooser(app, { id, item });
  const picker = createWordPicker({ item, change, onPick() { refresh(); colour.node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  const colour = swatchRow({
    label: 'Colour', colours: TEXT_COLORS, done, step: 'any-color', read: () => item() && (picker.active ? picker.colour() : item().style.color),
    write: (color, step) => (picker.active ? picker.paint(color, step) : restyle({ color }, step)),
  });
  const decoration = chips({ options: TEXT_DECORATIONS, read: () => item()?.style.decoration, choose: (id) => restyle({ decoration: id }), className: 'even' });
  const accent = swatchRow({ label: 'Edge', colours: TEXT_COLORS, done, step: 'any-accent', read: () => item()?.style.accent, write: (color, step) => restyle({ accent: color }, step) });
  const labels = LETTER_MOTIONS.map(movingLabel);
  const motion = chips({
    className: 'scrolling motions', options: LETTER_MOTIONS.map((option, i) => ({ ...option, content: labels[i].node })), read: () => item()?.letterMotion,
    choose: (letterMotion) => {
      change((it) => ({ ...it, letterMotion, letterOffset: 0 }));
      playItem(LETTER_PREVIEW_SECONDS);
    },
  });
  const exitLabels = LETTER_EXITS.map(movingLabel);
  const exit = chips({
    className: 'scrolling motions', options: LETTER_EXITS.map((option, i) => ({ ...option, content: exitLabels[i].node })), read: () => item()?.letterExit ?? 'none',
    choose: (letterExit) => { change((it) => ({ ...it, letterExit })); if (letterExit !== 'none') playEnd(EXIT_PREVIEW_SECONDS); },
  });
  const size = slider({ label: 'Size', min: 0.03, max: 0.4, step: 0.005, format: percent, done,
    read: () => item()?.style.size ?? 0.1, write: (value) => restyle({ size: value }, 'text-size') });
  const controls = [fonts, colour, picker, decoration, accent, size, motion, exit];
  const everywhereButton = (label, share, said) => el('button', { type: 'button', className: 'soft-button', onClick: () => {
    app.store.apply((p) => share(p, id, localT()));
    app.notices.say(said);
  } }, label);
  const everywhere = el('div', { className: 'stack' },
    everywhereButton('Use this style on all text', shareTextStyle, 'All your text now has this style.'),
    everywhereButton('Put all text in this place', shareTextPlace, 'All your text is now in this place, at this size.'));
  const refresh = () => {
    if (!item()) return;
    everywhere.hidden = app.store.project.layers.filter((layer) => layer.kind === 'text').length < 2;
    if (document.activeElement !== words && words.value !== item().text) words.value = item().text;
    accent.node.hidden = item().style.decoration === 'plain';
    accent.rename(TEXT_DECORATIONS.find(({ id: known }) => known === item().style.decoration)?.label ?? 'Edge');
    words.hidden = tab !== 'font';
    colour.rename(picker.active ? 'Word' : 'Colour');
    controls.forEach((control) => control.refresh());
    tabs.refresh();
    Object.entries(pages).forEach(([id, page]) => { page.hidden = id !== tab; });
  };
  let tab = 'font';
  const pages = {
    font: el('div', {}, fonts.node, size.node, everywhere), colour: el('div', {}, colour.node, picker.node, decoration.node, accent.node),
    letters: el('div', {}, el('h3', {}, 'How the letters appear'), motion.node, el('h3', {}, 'How they disappear'), exit.node),
  };
  const tabs = chips({ options: TABS, read: () => tab, choose: (id) => { tab = id; refresh(); }, className: 'tabs' });
  refresh();
  return {
    node: panelFrame({ title: 'Text', extra: tabs.node, onClose: app.session.closePanel, body: [words, ...Object.values(pages)] }),
    startTyping() { words.focus(); words.setSelectionRange(item().text === 'Your text' ? 0 : words.value.length, words.value.length); },
    refresh, destroy: () => [...labels, ...exitLabels].forEach((label) => label.destroy()),
  };
}
