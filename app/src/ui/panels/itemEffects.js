export function createItemEffects({ item, change }) {
  const edit = (update) => (it) => ({ ...it, effects: update(it.effects) });
  return {
    effectOf: (type) => item()?.effects.find((effect) => effect.type === type),
    replaceAll: (update) => change(edit(update)),
    tune: (type, patch, step) => change(edit((effects) => effects.map((effect) => (effect.type === type ? { ...effect, ...patch } : effect))), step),
    remove: (type) => change(edit((effects) => effects.filter((effect) => effect.type !== type))),
  };
}
