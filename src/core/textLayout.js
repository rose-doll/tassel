import { lettersOf } from './letterMotion.js';

function breakWord(word, widthOf, limit) {
  const pieces = [''];
  for (const letter of lettersOf(word)) {
    const longer = pieces.at(-1) + letter;
    if (pieces.at(-1) && widthOf(longer) > limit) pieces.push(letter); else pieces[pieces.length - 1] = longer;
  }
  return pieces;
}

function wrapLine(line, widthOf, limit) {
  if (widthOf(line) <= limit) return [line];
  const lines = [''];
  for (const word of line.split(' ')) {
    const joined = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (widthOf(joined) <= limit) { lines[lines.length - 1] = joined; continue; }
    const pieces = breakWord(word, widthOf, limit);
    if (lines.at(-1)) lines.push(...pieces); else lines.splice(-1, 1, ...pieces);
  }
  return lines;
}

export const wrapText = (text, widthOf, limit) => text.split('\n').flatMap((line) => wrapLine(line, widthOf, limit));
