import { momentOf } from './itemMotion.js';
import { keySpan, pasteKeys, playsStraight } from './keyframes.js';

const SAME = 1 / 60;

export function pasteAt(project, item, copied, t) {
  const span = item.repeat ? keySpan(item) : null;
  const repeating = span ? Object.keys(copied).filter((prop) => !playsStraight(item, prop)) : [];
  const length = Math.max(0, ...repeating.flatMap((prop) => copied[prop].map((key) => key.t)));
  const start = (prop) => Math.max(span.from, Math.min(momentOf(project, item, prop, t), span.to - length));
  const starts = new Map(repeating.map((prop) => [prop, start(prop)]));
  const next = pasteKeys(item, copied, (prop) => starts.get(prop) ?? t);
  return {
    item: next,
    moved: [...starts.values()].some((from) => Math.abs(from - t) > SAME),
    longer: Boolean(span) && keySpan(next).length > span.length + SAME,
  };
}
