import { FONT_GROUPS, FONTS, SAMPLE_SHARE } from '../../config/fonts.js';
import { quickOptions } from '../../core/optionSearch.js';
import { addMedia, updateItem } from '../../core/projectEdits.js';
import { isOwnFont } from '../../core/projectMedia.js';
import { fontCss, openOwnFont } from '../../render/fontLoading.js';
import { createFavouriteChoices } from '../../state/favouriteChoices.js';
import { fontShelf } from '../../storage/fontShelf.js';
import { chips } from '../controls.js';
import { el } from '../elementBuilder.js';
import { ACCEPT, pickFiles } from '../filePicker.js';
import { icon } from '../icons.js';
import { openOptionBrowser } from '../optionBrowser.js';
import { NO_SPACE, isOutOfSpace } from '../spaceMessages.js';

const QUICK_COUNT = 12;
const SAMPLE_PIXELS = 25;
const SAMPLE_LETTERS = 14;
const ROOMY_LETTERS = 10;
const GROUPS = [...FONT_GROUPS, { id: 'own', label: 'My fonts' }];

export function createFontChooser(app, { id, item }) {
  const { store, media, notices, preferences } = app;
  const favourites = createFavouriteChoices(preferences, 'fonts');
  let own = [];
  let row = null;
  const node = el('div', {});
  const list = () => [...own.map((record) => ({ id: record.id, label: record.name, group: 'own', own: true })), ...FONTS];

  async function choose(font) {
    if (isOwnFont(font)) {
      const { name } = own.find((record) => record.id === font);
      await media.bring(font);
      store.apply((p) => updateItem(addMedia(p, { id: font, kind: 'font', name }), id, (it) => ({ ...it, style: { ...it.style, font } })));
      return;
    }
    store.apply((p) => updateItem(p, id, (it) => ({ ...it, style: { ...it.style, font } })));
  }

  async function reload() {
    own = await fontShelf.list().catch(() => []);
    await Promise.all(own.map((record) => openOwnFont(record.id, record.blob).catch(() => {})));
  }

  async function addOwn() {
    const [file] = await pickFiles(ACCEPT.fonts, false);
    if (!file) return;
    if (/\.zip$/i.test(file.name)) { notices.problem('That is a zip file. Tap it in Files to open it, then choose the font inside.'); return; }
    try {
      await openOwnFont('trial', file);
      const record = await fontShelf.add(file);
      await reload();
      favourites.used(record.id);
      await choose(record.id);
      notices.say(`"${record.name}" added. Check that its licence allows how you want to use it.`);
    } catch (error) {
      console.warn(error);
      notices.problem(isOutOfSpace(error) ? NO_SPACE : 'That file is not a font this device can read. Its name should end in .ttf, .otf or .woff2.');
    }
  }

  async function removeOwn({ id: font, label }) {
    const isUsed = ({ layers }) => layers.some((layer) => layer.style?.font === font);
    if (isUsed(store.project)) { notices.problem(`"${label}" is used in this edit.`); return; }
    if (store.couldShow(isUsed)) { notices.problem(`"${label}" is still needed for Undo. Close this edit, open it again, then delete the font.`); return; }
    const using = await fontShelf.remove(font);
    if (using.length) { notices.problem(`"${label}" is still used in ${using.join(', ')}.`); return; }
    favourites.forget(font);
    await reload();
  }

  function sample({ id: font }) {
    const words = item()?.text.split('\n')[0].trim().slice(0, SAMPLE_LETTERS) || 'Your text';
    const text = el('span', { className: 'font-sample' }, words);
    text.style.font = fontCss(font, SAMPLE_PIXELS * (SAMPLE_SHARE[font] ?? 1) * Math.min(1, ROOMY_LETTERS / words.length));
    return text;
  }

  async function openAll() {
    await openOptionBrowser({
      title: 'Fonts', placeholder: 'Search, like cute or horror', list, groups: GROUPS, favourites, choose, draw: sample,
      isOn: (font) => item()?.style.font === font, extra: { label: 'Add my own font', icon: 'plus', run: addOwn }, remove: removeOwn,
    });
    drawRow();
  }

  function drawRow() {
    const options = quickOptions(list(), { favourites: favourites.favourites, recents: favourites.recents, current: item()?.style.font }, QUICK_COUNT);
    row = chips({ className: 'scrolling', options, read: () => item()?.style.font, choose });
    row.node.querySelectorAll('.chip').forEach((chip, i) => { chip.style.font = fontCss(options[i].id, 17); });
    row.node.prepend(el('button', { type: 'button', className: 'chip all-options', 'data-sound': 'open', onClick: openAll }, icon('search'), el('span', {}, 'All fonts')));
    node.replaceChildren(row.node);
  }

  drawRow();
  reload().then(() => { if (own.length) drawRow(); });
  return { node, refresh: () => row.refresh() };
}
