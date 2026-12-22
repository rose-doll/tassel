import { mergeFavourites, mergeLooks } from '../core/choiceMerging.js';

export const choicesToBackUp = ({ values }) => ({ favourites: values.favourites, looks: values.looks });

export function bringBackChoices(preferences, saved) {
  const { favourites, looks } = preferences.values;
  const merged = mergeLooks(looks, saved?.looks);
  const hearted = mergeFavourites(favourites, saved?.favourites, merged.newIds);
  const changed = (before, after) => JSON.stringify(before) !== JSON.stringify(after);
  const [newLooks, newHearts] = [changed(looks, merged.looks), changed(favourites, hearted)];
  if (newLooks) preferences.set('looks', merged.looks);
  if (newHearts) preferences.set('favourites', hearted);
  return newLooks || newHearts;
}
