import { iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { icon } from './icons.js';
import { closeSoftly } from './motion.js';
import { createOptionFilters } from './optionFilters.js';

function favouriteHeart(option, favourites) {
  const loved = () => favourites.favourites.includes(option.id);
  const heart = iconButton('heart', `Favourite ${option.label}`, () => { favourites.toggle(option.id); heart.setAttribute('aria-pressed', String(loved())); });
  heart.classList.add('heart');
  heart.setAttribute('aria-pressed', String(loved()));
  return heart;
}

const anyOf = (options) => options[Math.floor(Math.random() * options.length)];

export function openOptionBrowser({ title, placeholder, list, groups, favourites, isOn, choose, draw, extra, remove, pictures = false, surprise = false, skipSurprise = null, footer = null, remember = true, noResults }) {
  return new Promise((resolve) => {
    const grid = el('div', { className: 'option-grid' });
    const empty = el('p', { className: 'hint' });
    const made = new Map();
    const filters = createOptionFilters({ placeholder, list, groups, favourites, noResults, onChange() { refresh(); body.scrollTop = 0; } });

    function tile(option) {
      const pick = el('button', { type: 'button', className: 'option', 'aria-label': option.flashing ? `${option.label}, flashes` : option.label, onClick: () => use(option) },
        draw(option), el('small', {}, option.label), option.flashing ? el('i', { className: 'flash-mark' }, icon('flash')) : null);
      const bin = option.own && remove && iconButton('trash', `Delete ${option.label}`, async () => { await remove(option); refresh(); });
      bin?.classList.add('bin');
      return { node: el('div', { className: 'option-tile' }, pick, favouriteHeart(option, favourites), bin || null), refresh: () => pick.setAttribute('aria-pressed', String(isOn(option.id))) };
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
      const options = filters.shown();
      filters.refresh();
      const tiles = options.map(tileOf);
      tiles.forEach((each) => each.refresh());
      grid.replaceChildren(...tiles.map((each) => each.node));
      flashNote.hidden = !options.some(({ flashing }) => flashing);
      empty.hidden = options.length > 0;
      empty.textContent = filters.emptyNote();
    }

    const flashNote = el('p', { className: 'hint flash-note' }, icon('flash'), 'These flash quickly, which can bother some people.');
    const body = el('div', { className: 'option-body' }, grid, empty, flashNote);
    const chance = surprise && el('button', { type: 'button', className: 'soft-button', onClick() {
      const others = filters.shown().filter(({ id }) => id !== skipSurprise && !isOn(id));
      const calm = others.filter(({ flashing }) => !flashing);
      const picked = anyOf(calm.length ? calm : others);
      if (!picked) return;
      use(picked);
      tileOf(picked).node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } }, icon('dice'), el('span', {}, 'Surprise me'));
    const more = extra && el('button', { type: 'button', className: 'soft-button', onClick: async () => { await extra.run(); filters.showAll(); refresh(); } }, icon(extra.icon), el('span', {}, extra.label));
    const dialog = el('dialog', { className: `option-sheet ${pictures ? 'pictures' : ''}`, 'aria-label': title },
      el('header', {}, el('h2', {}, title), iconButton('check', 'Done', () => closeSoftly(dialog), { 'data-sound': 'close' })),
      filters.searchBox, filters.tabs, body, el('div', { className: 'option-buttons' }, chance || null, footer, more || null));
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeSoftly(dialog); });
    dialog.addEventListener('close', () => { dialog.remove(); resolve(); });
    refresh();
    showDialog(dialog);
    document.activeElement?.blur();
  });
}
