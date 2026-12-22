import { FLIPBOOK } from '../config/flipbookSettings.js';

const wrap = (n, length) => ((n % length) + length) % length;

export function pageIndexAt({ ids, seconds, play }, t) {
  const turn = Math.floor(t / seconds + 1e-6);
  if (play === 'once') return Math.min(Math.max(turn, 0), ids.length - 1);
  if (play !== 'swing' || ids.length < 3) return wrap(turn, ids.length);
  const round = wrap(turn, ids.length * 2 - 2);
  return round < ids.length ? round : ids.length * 2 - 2 - round;
}

export const pictureIdAt = (item, localT) => (item.pages ? item.pages.ids[pageIndexAt(item.pages, item.trimStart + localT)] : item.mediaId);

export const createPages = (ids) => ({ ids, seconds: 1 / FLIPBOOK.perSecond.usual, play: 'loop' });

const turnsOf = ({ ids, play }) => (play === 'swing' && ids.length > 2 ? ids.length * 2 - 2 : ids.length);
export const roundSeconds = (pages) => turnsOf(pages) * pages.seconds;

export function flipbookLength(pages) {
  const round = roundSeconds(pages);
  return pages.play === 'once' ? round : round * Math.max(1, Math.ceil(FLIPBOOK.leastSeconds / round - 1e-6));
}

const secondsNeeded = (item) => roundSeconds(item.pages) - item.trimStart;
export const showsAllPages = (item) => item.duration >= secondsNeeded(item) - 1e-3;
const isLong = (item, seconds) => Math.abs(item.duration - seconds) < 1e-3;
const isOwnLength = (item) => !item.trimStart && (isLong(item, flipbookLength(item.pages)) || isLong(item, item.pages.heldTo ?? Infinity));

export const holdTo = (item, most) => (item.duration <= most ? item
  : { ...item, duration: most, ...(isOwnLength(item) && { pages: { ...item.pages, heldTo: most } }) });

export const playOnTo = (item, end) => ({ ...item, duration: end, pages: { ...item.pages, heldTo: end } });
export const isPlayingOn = (item) => isOwnLength(item) && item.duration > flipbookLength(item.pages) + 1e-3;

function withLength(before, after) {
  if (isOwnLength(before)) return { ...after, duration: flipbookLength(after.pages), pages: { ...after.pages, heldTo: undefined } };
  return showsAllPages(before) ? { ...after, duration: Math.max(after.duration, secondsNeeded(after)) } : after;
}

export function setPageRate(item, perSecond) {
  const seconds = 1 / perSecond;
  const factor = seconds / item.pages.seconds;
  return withLength(item, { ...item, pages: { ...item.pages, seconds }, trimStart: item.trimStart * factor });
}

export const withPages = (item, ids) => (ids.length ? withLength(item, { ...item, mediaId: ids[0], pages: { ...item.pages, ids } }) : item);

export const setPagePlay = (item, play) => withLength(item, { ...item, pages: { ...item.pages, play } });

export function movePage(item, index, step) {
  const ids = [...item.pages.ids];
  const to = index + step;
  if (to < 0 || to >= ids.length) return item;
  [ids[index], ids[to]] = [ids[to], ids[index]];
  return withPages(item, ids);
}
export const holdPage = (item, index) => withPages(item, item.pages.ids.toSpliced(index, 0, item.pages.ids[index]));
export const removePage = (item, index) => withPages(item, item.pages.ids.toSpliced(index, 1));

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
export const ORDERS = {
  name: (a, b) => byName.compare(a.name, b.name),
  date: (a, b) => (a.madeAt ?? 0) - (b.madeAt ?? 0) || byName.compare(a.name, b.name),
};
export const orderPages = (item, media, order) => withPages(item, [...item.pages.ids].sort((a, b) => ORDERS[order](media[a], media[b])));

export function inDrawingOrder(files) {
  const stems = new Set(files.map(({ name }) => name.replace(/\d+(?=\D*$)/, '#')));
  const numbered = files.every(({ name }) => /\d/.test(name));
  return stems.size === 1 && numbered ? [...files].sort(ORDERS.name) : files;
}
