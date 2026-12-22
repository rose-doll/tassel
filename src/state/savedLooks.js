const PREFIX = 'look-';

export function createSavedLooks(preferences) {
  const list = () => preferences.values.looks ?? [];
  return {
    list,
    find: (id) => list().find((look) => look.id === id),
    add(effects) {
      const number = 1 + Math.max(0, ...list().map((look) => look.number));
      const look = { id: `${PREFIX}${number}`, number, label: `My look ${number}`, effects: effects.map(({ type, amount, onBeat, colour }) => ({ type, amount, onBeat, ...(colour ? { colour } : {}) })) };
      preferences.set('looks', [look, ...list()]);
      return look;
    },
    remove: (id) => preferences.set('looks', list().filter((look) => look.id !== id)),
  };
}
