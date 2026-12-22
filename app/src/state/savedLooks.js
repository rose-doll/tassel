import { nextLookNumber, numberedLook } from '../core/choiceMerging.js';

export function createSavedLooks(preferences) {
  const list = () => preferences.values.looks ?? [];
  return {
    list,
    find: (id) => list().find((look) => look.id === id),
    add(effects) {
      const look = numberedLook(nextLookNumber(list()), effects.map(({ type, amount, onBeat, colour }) => ({ type, amount, onBeat, ...(colour ? { colour } : {}) })));
      preferences.set('looks', [look, ...list()]);
      return look;
    },
    remove: (id) => preferences.set('looks', list().filter((look) => look.id !== id)),
  };
}
