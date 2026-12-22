const RECENT_COUNT = 8;

export function createFavouriteChoices(preferences, kind) {
  const read = (name) => preferences.values[name]?.[kind] ?? [];
  const write = (name, ids) => preferences.set(name, { ...preferences.values[name], [kind]: ids });
  return {
    get favourites() { return read('favourites'); },
    get recents() { return read('recents'); },
    toggle: (id) => write('favourites', read('favourites').includes(id) ? read('favourites').filter((other) => other !== id) : [id, ...read('favourites')]),
    used: (id) => write('recents', [id, ...read('recents').filter((other) => other !== id)].slice(0, RECENT_COUNT)),
    forget: (id) => ['favourites', 'recents'].forEach((name) => write(name, read(name).filter((other) => other !== id))),
  };
}
