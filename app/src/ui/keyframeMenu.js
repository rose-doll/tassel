import { copyKeys, hasKeyAt, isAnimated, keyAt, PROPERTIES, removeKeysAt, toggleKey, toggleKeysAt } from '../core/keyframes.js';
import { curveAt, withCurveAt } from '../core/curveCopying.js';
import { pasteAt } from '../core/keyframePasting.js';
import { momentOf } from '../core/itemMotion.js';
import { updateItem } from '../core/projectEdits.js';
import { findItem, startOf } from '../core/timelineMath.js';
import { openMenu } from './menuDialog.js';

const STAR_WITHIN = 'This move repeats, so the star was added to the repeating part.';
const STAR_ELSEWHERE = 'The repeating part already has a star at this moment. Tap it in the first repeat to change or remove it.';
const STAR_BESIDE = 'Star added. The repeating part did not change. To make it longer, slide its last star on the bar.';
const PASTED = 'Keyframes pasted at the red line.';
const PASTED_WITHIN = 'This move repeats, so the keyframes were added to the repeating part.';
const PASTED_LONGER = 'Keyframes pasted. The repeating part is now longer to fit them.';
const SAME_MOMENT = 1 / 60;
const COPIED = 'Copied. Move the red line, then tap Paste.';
const CURVE_COPIED = 'Curve copied. Hold another star, or open Curve, to paste it.';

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

export function copyCurve({ keyClipboard, notices }, ease) {
  keyClipboard.holdCurve(ease);
  notices.say(CURVE_COPIED);
}

export async function openKeyframeMenu(app, { id, t }) {
  const ease = curveAt(findItem(app.store.project, id).item, t, app.session.state.property);
  const choice = await openMenu({ label: 'Keyframe', actions: [
    { id: 'copy', icon: 'copy', label: 'Copy this keyframe' },
    { id: 'all', icon: 'copyAll', label: 'Copy all keyframes here' },
    app.keyClipboard.held && { id: 'paste', icon: 'paste', label: 'Paste at the red line' },
    ease && { id: 'copyCurve', icon: 'curve', label: 'Copy its curve' },
    ease && app.keyClipboard.curve && { id: 'pasteCurve', icon: 'curve', label: 'Paste the curve here' },
    { id: 'remove', icon: 'trash', label: 'Delete this keyframe', sound: 'remove' },
  ].filter(Boolean) });
  if (!findItem(app.store.project, id)) return;
  if (choice === 'copy') copyFrom(app, id, t);
  if (choice === 'all') copyFrom(app, id);
  if (choice === 'paste') pasteOnto(app, id);
  if (choice === 'copyCurve') copyCurve(app, ease);
  if (choice === 'pasteCurve') {
    app.store.apply((project) => updateItem(project, id, (it) => withCurveAt(it, t, app.keyClipboard.curve)));
    app.notices.say('Curve pasted for every move at this keyframe.');
  }
  if (choice === 'remove') app.store.apply((project) => updateItem(project, id, (it) => removeKeysAt(it, t)));
}
