import { lettersOf } from './letterMotion.js';

export const wordsOf = (text) => text.split(/\s+/).filter(Boolean);

export function createWordFinder(text) {
  const letters = lettersOf(text);
  let at = 0;
  let word = -1;
  let between = true;
  return (letter) => {
    while (at < letters.length) {
      const next = letters[at];
      const space = /^\s+$/.test(next);
      if (!space && between) word += 1;
      between = space;
      at += 1;
      if (next === letter) break;
    }
    return word;
  };
}

export function carryWordColours(before, after, colours) {
  if (!Object.keys(colours ?? {}).length) return colours ?? {};
  const [old, now] = [wordsOf(before), wordsOf(after)];
  let start = 0;
  while (start < Math.min(old.length, now.length) && old[start] === now[start]) start += 1;
  let end = 0;
  while (end < Math.min(old.length, now.length) - start && old[old.length - 1 - end] === now[now.length - 1 - end]) end += 1;
  const sameCount = old.length === now.length;
  return Object.fromEntries(Object.entries(colours).flatMap(([place, colour]) => {
    const i = Number(place);
    if (i < start || sameCount) return i < now.length ? [[i, colour]] : [];
    return i >= old.length - end ? [[i + now.length - old.length, colour]] : [];
  }));
}
