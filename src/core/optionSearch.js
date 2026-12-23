const plain = (text) => text.toLowerCase().replace(/\bb\s?&\s?w\b/g, 'bw').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const wordsOf = (text) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

export function lettersApart(a, b) {
  let [older, old] = [null, Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (older && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
    }
    [older, old] = [old, row];
  }
  return old[b.length];
}

const SLIPPED = 2;
const slipsAllowed = (length) => (length < 4 ? 0 : length < 8 ? 1 : 2);

function fit(typed, words) {
  if (words.some((word) => word.startsWith(typed))) return 0;
  if (typed.length > 2 && words.some((word) => word.includes(typed))) return 1;
  const slips = slipsAllowed(typed.length);
  return slips && words.some((word) => Math.min(lettersApart(typed, word), lettersApart(typed, word.slice(0, typed.length))) <= slips) ? SLIPPED : null;
}

export function searchOptions(options, typed) {
  const asked = wordsOf(typed);
  if (!asked.length) return options;
  const found = options.map((option, order) => {
    const name = wordsOf(option.label);
    const others = wordsOf(`${option.group ?? ''} ${option.words ?? ''}`);
    let score = 0;
    let loose = false;
    for (const word of asked) {
      const [byName, byOther] = [fit(word, name), fit(word, others)];
      if (byName === null && byOther === null) return null;
      const best = Math.min(byName ?? 9, (byOther ?? 9) + 0.5);
      loose ||= best >= SLIPPED;
      score += best;
    }
    return { option, order, score, loose };
  }).filter(Boolean);
  const spelt = found.filter(({ loose }) => !loose);
  return (spelt.length ? spelt : found).sort((a, b) => a.score - b.score || a.order - b.order).map(({ option }) => option);
}

export const popularFirst = (options, ids) => [...ids.map((id) => options.find((option) => option.id === id)).filter(Boolean), ...options.filter(({ id }) => !ids.includes(id))];

export function quickOptions(options, { favourites, recents, current }, count) {
  const byId = new Map(options.map((option) => [option.id, option]));
  const ids = [...new Set([...favourites, ...recents, ...options.map(({ id }) => id)])].filter((id) => byId.has(id)).slice(0, count);
  if (byId.has(current) && !ids.includes(current)) ids.splice(-1, 1, current);
  return ids.map((id) => byId.get(id));
}
