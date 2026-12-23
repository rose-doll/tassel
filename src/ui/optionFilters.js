import { searchOptions } from '../core/optionSearch.js';
import { chips } from './controls.js';
import { el } from './elementBuilder.js';
import { icon } from './icons.js';

const ALL = 'all';
const LOVED = 'loved';
const RECENT = 'recent';

export function createOptionFilters({ placeholder, list, groups, favourites, onChange, noResults = 'No results. Try another word.' }) {
  let group = ALL;
  const input = el('input', { type: 'search', placeholder, 'aria-label': placeholder, enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  const names = Object.fromEntries(groups.map(({ id, label }) => [id, label]));
  const typed = () => input.value.trim();
  const turnTo = (id) => { group = id; input.value = ''; };
  const tabs = chips({
    className: 'scrolling', options: [{ id: ALL, label: 'All' }, { id: LOVED, label: 'Favourites' }, { id: RECENT, label: 'Recent' }, ...groups],
    read: () => (typed() ? null : group), choose(id) { turnTo(id); onChange(); },
  });
  input.addEventListener('input', onChange);
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') input.blur(); });

  return {
    searchBox: el('label', { className: 'search-box' }, icon('search'), input),
    tabs: tabs.node,
    refresh: tabs.refresh,
    showAll: () => turnTo(ALL),
    shown() {
      const options = list();
      if (typed()) return searchOptions(options.map((option) => ({ ...option, group: names[option.group] })), typed());
      const pick = (ids) => ids.map((id) => options.find((option) => option.id === id)).filter(Boolean);
      if (group === LOVED) return pick(favourites.favourites);
      if (group === RECENT) return pick(favourites.recents);
      return group === ALL ? options : options.filter((option) => option.group === group);
    },
    emptyNote() {
      if (typed()) return noResults;
      if (group === LOVED) return 'Tap a heart to add it to your favourites.';
      return group === RECENT ? 'The ones you use will show here.' : groups.find(({ id }) => id === group)?.empty ?? 'Nothing here yet.';
    },
  };
}
