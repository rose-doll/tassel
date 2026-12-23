import { searchOptions } from '../core/optionSearch.js';
import { chips, iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { icon } from './icons.js';
import { closeSoftly } from './motion.js';

const ALL = 'all';
const LOVED = 'loved';
const RECENT = 'recent';

export function openOptionBrowser({ title, placeholder, list, groups, favourites, isOn, choose, draw, extra, remove, pictures = false, surprise = false, skipSurprise = null, footer = null, remember = true, noResults = 'No results. Try another word.' }) {
  return new Promise((resolve) => {
    let group = ALL;
    const search = el('input', { type: 'search', placeholder, 'aria-label': placeholder, enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const grid = el('div', { className: 'option-grid' });
    const empty = el('p', { className: 'hint' });
    const made = new Map();
    const names = Object.fromEntries(groups.map(({ id, label }) => [id, label]));

    function shown() {
      const options = list();
      if (search.value.trim()) return searchOptions(options.map((option) => ({ ...option, group: names[option.group] })), search.value);
      const pick = (ids) => ids.map((id) => options.find((option) => option.id === id)).filter(Boolean);
      if (group === LOVED) return pick(favourites.favourites);
      if (group === RECENT) return pick(favourites.recents);
      return group === ALL ? options : options.filter((option) => option.group === group);
    }

    function tile(option) {
      const loved = () => favourites.favourites.includes(option.id);
      const heart = iconButton('heart', `Favourite ${option.label}`, () => { favourites.toggle(option.id); heart.setAttribute('aria-pressed', String(loved())); });
      heart.classList.add('heart');
      heart.setAttribute('aria-pressed', String(loved()));
      const pick = el('button', { type: 'button', className: 'option', 'aria-label': option.flashing ? `${option.label}, flashes` : option.label, onClick: () => use(option) },
        draw(option), el('small', {}, option.label), option.flashing ? el('i', { className: 'flash-mark' }, icon('flash')) : null);
      const bin = option.own && remove && iconButton('trash', `Delete ${option.label}`, async () => { await remove(option); refresh(); });
      bin?.classList.add('bin');
      return { node: el('div', { className: 'option-tile' }, pick, heart, bin || null), refresh: () => pick.setAttribute('aria-pressed', String(isOn(option.id))) };
    }

    async function use({ id }) {
      if (remember) favourites.used(id);
      await choose(id);
      made.forEach((each) => each.refresh());
    }
    function tileOf(option) {
      if (!made.has(option.id)) made.set(option.id, tile(option));
      return made.get(option.id);
    }

    function refresh() {
      const options = shown();
      tabs.refresh();
      const tiles = options.map(tileOf);
      tiles.forEach((each) => each.refresh());
      grid.replaceChildren(...tiles.map((each) => each.node));
      flashNote.hidden = !options.some(({ flashing }) => flashing);
      empty.hidden = options.length > 0;
      empty.textContent = search.value.trim() ? noResults
        : group === LOVED ? 'Tap a heart to add it to your favourites.' : group === RECENT ? 'The ones you use will show here.' : groups.find(({ id }) => id === group)?.empty ?? 'Nothing here yet.';
    }

    const tabs = chips({
      className: 'scrolling', options: [{ id: ALL, label: 'All' }, { id: LOVED, label: 'Favourites' }, { id: RECENT, label: 'Recent' }, ...groups],
      read: () => (search.value.trim() ? null : group), choose(id) { group = id; search.value = ''; refresh(); body.scrollTop = 0; },
    });
    search.addEventListener('input', () => { refresh(); body.scrollTop = 0; });
    search.addEventListener('keydown', (event) => { if (event.key === 'Enter') search.blur(); });
    const flashNote = el('p', { className: 'hint flash-note' }, icon('flash'), 'These flash quickly, which can bother some people.');
    const body = el('div', { className: 'option-body' }, grid, empty, flashNote);
    const chance = surprise && el('button', { type: 'button', className: 'soft-button', onClick() {
      const others = shown().filter(({ id }) => id !== skipSurprise && !isOn(id));
      const calm = others.filter(({ flashing }) => !flashing);
      const choices = calm.length ? calm : others;
      if (!choices.length) return;
      const picked = choices[Math.floor(Math.random() * choices.length)];
      use(picked);
      tileOf(picked).node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } }, icon('dice'), el('span', {}, 'Surprise me'));
    const more = extra && el('button', { type: 'button', className: 'soft-button', onClick: async () => { await extra.run(); group = ALL; search.value = ''; refresh(); } }, icon(extra.icon), el('span', {}, extra.label));
    const dialog = el('dialog', { className: `option-sheet ${pictures ? 'pictures' : ''}`, 'aria-label': title },
      el('header', {}, el('h2', {}, title), iconButton('check', 'Done', () => closeSoftly(dialog), { 'data-sound': 'close' })),
      el('label', { className: 'search-box' }, icon('search'), search), tabs.node, body, el('div', { className: 'option-buttons' }, chance || null, footer, more || null));
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeSoftly(dialog); });
    dialog.addEventListener('close', () => { dialog.remove(); resolve(); });
    refresh();
    showDialog(dialog);
    document.activeElement?.blur();
  });
}
