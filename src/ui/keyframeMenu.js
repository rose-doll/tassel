import { copyKeys, hasKeyAt, isAnimated, keyAt, PROPERTIES, removeKeysAt, toggleKey, toggleKeysAt } from '../core/keyframes.js';
import { pasteAt } from '../core/keyframePasting.js';
import { momentOf } from '../core/itemMotion.js';
import { updateItem } from '../core/projectEdits.js';
import { findItem, startOf } from '../core/timelineMath.js';
import { openMenu } from './menuDialog.js';

const STAR_WITHIN = 'This move repeats, so the star went into the part that repeats.';
const STAR_ELSEWHERE = 'This moment of the repeat already has a star. Tap that star on the bar to change or remove it.';
const STAR_BESIDE = 'Star added. The part that repeats stays the same. Slide its last star on the bar to make it longer.';
const PASTED = 'Keyframes pasted at the red line.';
const PASTED_WITHIN = 'This move repeats, so the keyframes went into the part that repeats.';
const PASTED_LONGER = 'Keyframes pasted. The part that repeats is longer now, so they all fit.';
const SAME_MOMENT = 1 / 60;
const COPIED = 'Copied. Move the red line, then tap Paste.';

export function tapStar({ store, notices }, id, t, prop = null) {
  const { item } = findItem(store.project, id);
  const shown = (one) => momentOf(store.project, item, one, t);
  const starred = (it) => Boolean(prop ? keyAt(it, prop, t) : hasKeyAt(it, t));
  const next = prop ? toggleKey(item, prop, t, shown(prop)) : toggleKeysAt(item, t, shown);
  if (next === item) { notices.say(STAR_ELSEWHERE); return; }
  store.apply((project) => updateItem(project, id, () => next));
  if (starred(item)) return;
  const beside = !prop && PROPERTIES.some((one) => isAnimated(item, one) && Math.abs(shown(one) - t) > SAME_MOMENT);
  if (!starred(next)) notices.say(STAR_WITHIN); else if (beside) notices.say(STAR_BESIDE);
}

export function copyFrom({ store, keyClipboard, notices }, id, t = null) {
  const found = findItem(store.project, id);
  const keys = found && copyKeys(found.item, t);
  if (!keys) { notices.problem('There are no keyframes here to copy.'); return; }
  keyClipboard.hold(keys);
  notices.say(COPIED);
}

export function pasteOnto({ store, player, keyClipboard, notices }, id) {
  if (!keyClipboard.held) { notices.problem('Copy some keyframes first. Hold a star to copy it.'); return; }
  const { item } = findItem(store.project, id);
  const t = Math.min(Math.max(player.time - startOf(store.project, id), 0), item.duration);
  const pasted = pasteAt(store.project, item, keyClipboard.held, t);
  store.apply((project) => updateItem(project, id, () => pasted.item));
  notices.say(pasted.longer ? PASTED_LONGER : pasted.moved ? PASTED_WITHIN : PASTED);
}

export async function openKeyframeMenu(app, { id, t }) {
  const choice = await openMenu({ label: 'Keyframe', actions: [
    { id: 'copy', icon: 'copy', label: 'Copy this keyframe' },
    { id: 'all', icon: 'copyAll', label: 'Copy all keyframes here' },
    app.keyClipboard.held && { id: 'paste', icon: 'paste', label: 'Paste at the red line' },
    { id: 'remove', icon: 'trash', label: 'Delete this keyframe', sound: 'remove' },
  ].filter(Boolean) });
  if (!findItem(app.store.project, id)) return;
  if (choice === 'copy') copyFrom(app, id, t);
  if (choice === 'all') copyFrom(app, id);
  if (choice === 'paste') pasteOnto(app, id);
  if (choice === 'remove') app.store.apply((project) => updateItem(project, id, (it) => removeKeysAt(it, t)));
}
