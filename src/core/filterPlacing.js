export function placeFilters(effects, chosen, { filters, cutouts }) {
  const kept = effects.filter(({ type }) => !filters.has(type));
  const before = effects.findIndex(({ type }) => filters.has(type));
  const at = Math.max(kept.findLastIndex(({ type }) => cutouts.has(type)) + 1, before);
  return [...kept.slice(0, at), ...chosen, ...kept.slice(at)];
}
