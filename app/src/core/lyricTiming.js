const LAST_LINE_SECONDS = 3;
const SHORTEST = 0.15;

export const isNewTap = (marks, t) => !marks.length || t - marks.at(-1).t >= SHORTEST;

export const lyricLines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);

export function timeLyrics(lines, marks, endT) {
  let next = 0;
  return marks.flatMap((mark, i) => {
    if (!mark.words || next >= lines.length) return [];
    const text = lines[next];
    next += 1;
    const until = Math.min(marks[i + 1]?.t ?? mark.t + LAST_LINE_SECONDS, endT);
    return until - mark.t >= SHORTEST ? [{ text, start: mark.t, duration: until - mark.t }] : [];
  });
}
