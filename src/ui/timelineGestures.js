import { APP } from '../config/appConfig.js';
import { moveKeysAt } from '../core/keyframes.js';
import * as edits from '../core/projectEdits.js';
import { findItem, snapPoints, snapTime, startOf } from '../core/timelineMath.js';
import { carryClip } from './clipReorder.js';

const PEEK_INSET = 0.03;
const TAP_SLOP = 4;
const HOLD_MS = 330;
const HOLD_SLOP = 8;
const SIDEWAYS = 14;

export function attachTimelineGestures(scroller, app, { frame, clipTop, rowHeight, onHoldKey }) {
  const { store, player, session, sounds } = app;
  let drag = null;
  let hold = null;
  let carried = null;
  let pinch = null;
  let ignoreClick = false;

  function begin(event) {
    ignoreClick = false;
    if (player.playing) player.pause();
    const bar = event.target.closest('[data-item]');
    if (!bar || drag || carried) return;
    if (hold) { letGoOfHold(); return; }
    const { item, lane } = findItem(store.project, bar.dataset.item);
    const grip = event.target.closest('[data-grip]')?.dataset.grip;
    const star = event.target.closest('[data-key-time]');
    const mode = grip ?? (star ? 'key' : lane !== 'clips' && item.id === session.state.selectedId ? 'move' : null);
    const press = { bar, item, lane, x: event.clientX, y: event.clientY, pointerId: event.pointerId, at: event.timeStamp };
    if (mode) {
      event.preventDefault();
      startDrag(press, mode, star && Number(star.dataset.keyTime));
      if (mode === 'key') drag.menu = setTimeout(openStar, HOLD_MS);
    } else {
      hold = { ...press, timer: setTimeout(pickUp, HOLD_MS) };
    }
  }

  function openStar() {
    if (!drag || drag.moved) return;
    const { id, keyTime } = drag;
    drag = null;
    ignoreClick = true;
    onHoldKey({ id, t: keyTime });
  }

  function startDrag({ bar, item, lane, x, y, pointerId, at }, mode, keyTime) {
    drag = {
      bar, id: item.id, item, lane, mode, keyTime, x, y, pointerId, base: store.project,
      start: startOf(store.project, item.id), points: [...snapPoints(store.project, item.id), player.time], moved: false,
      step: `drag-${item.id}-${at}`,
    };
  }

  function letGoOfHold() {
    clearTimeout(hold?.timer);
    hold = null;
  }

  function pickUp() {
    const press = hold;
    hold = null;
    if (!findItem(store.project, press.item.id)) return;
    if (press.lane === 'clips') {
      if (store.project.clips.length < 2) return;
      carried = { ...carryClip({ node: frame, app, id: press.item.id, x: press.x, top: clipTop() }), pointerId: press.pointerId };
    } else {
      startDrag(press, 'move');
      press.bar.classList.add('dragging');
      sounds.play('open');
    }
    press.bar.setPointerCapture(press.pointerId);
    ignoreClick = true;
  }

  function snapped(t, points, reach) {
    const landed = snapTime(t, points, reach);
    const caught = landed === t ? null : landed;
    if (caught !== null && caught !== drag.caught) sounds.play('snap');
    drag.caught = caught;
    return landed;
  }

  function plan(seconds, rows) {
    const { base, id, item, start, points, mode, keyTime } = drag;
    const reach = APP.snapPixels / session.state.zoom;
    if (mode === 'end') {
      const end = snapped(start + item.duration + seconds, points, reach);
      return edits.trimEnd(base, id, end - start);
    }
    if (mode === 'start') {
      return edits.trimStart(base, id, snapped(start + seconds, points, reach) - start);
    }
    if (mode === 'key') {
      const wanted = snapped(start + keyTime + seconds, points, reach) - start;
      return edits.updateItem(base, id, (it) => {
        const moved = moveKeysAt(it, keyTime, wanted);
        drag.reached = moved.t;
        return moved.item;
      });
    }
    const stacked = drag.lane === 'layers' ? edits.restack(base, id, rows) : base;
    if (stacked !== drag.stacked) {
      if (drag.stacked) sounds.play('snap');
      drag.stacked = stacked;
    }
    if (!drag.sideways) return stacked;
    const free = start + seconds;
    const headSnaps = snapTime(free, points, reach) !== free;
    const edge = headSnaps ? 0 : item.duration;
    return edits.moveTo(stacked, id, snapped(free + edge, points, reach) - edge);
  }

  function move(event) {
    if (carried) { if (event.pointerId === carried.pointerId) carried.move(event.clientX); return; }
    if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > HOLD_SLOP) letGoOfHold();
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!findItem(store.project, drag.id)) { end(event); return; }
    const pixels = event.clientX - drag.x;
    const down = drag.mode === 'move' ? event.clientY - drag.y : 0;
    if (!drag.moved && Math.hypot(pixels, down) < TAP_SLOP) return;
    if (!drag.moved) {
      clearTimeout(drag.menu);
      drag.bar.setPointerCapture(event.pointerId);
      drag.bar.classList.add('dragging');
      drag.moved = true;
      ignoreClick = true;
    }
    if (Math.abs(pixels) > Math.max(Math.abs(down), TAP_SLOP) || Math.abs(pixels) > SIDEWAYS) drag.sideways = true;
    const next = plan(pixels / session.state.zoom, Math.round(down / rowHeight));
    store.apply(() => next, drag.step);
    if (drag.mode === 'move' || drag.lane === 'songs') return;
    const start = startOf(next, drag.id);
    const { duration } = findItem(next, drag.id).item;
    if (drag.mode === 'key') player.peek(start + Math.min(drag.reached, duration - PEEK_INSET));
    else player.peek(drag.mode === 'start' ? start + PEEK_INSET : start + duration - PEEK_INSET);
  }

  function end(event) {
    letGoOfHold();
    if (carried?.pointerId === event.pointerId) {
      carried.drop(event.type === 'pointerup');
      carried = null;
    }
    if (drag?.pointerId !== event.pointerId) return;
    const { bar, id } = drag;
    clearTimeout(drag.menu);
    bar.classList.remove('dragging');
    drag = null;
    store.endStep();
    player.peek(null);
    if (ignoreClick) session.select(id);
  }

  function onClick(event) {
    if (!ignoreClick) return;
    ignoreClick = false;
    event.stopImmediatePropagation();
  }
  const onMenu = (event) => event.preventDefault();

  const spread = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  function pinchStart(event) {
    if (event.touches.length !== 2) return;
    letGoOfHold();
    if (drag && !drag.moved) { clearTimeout(drag.menu); drag = null; }
    pinch = { spread: spread(event.touches), zoom: session.state.zoom };
  }
  function onTouchMove(event) {
    if (carried || drag) { event.preventDefault(); return; }
    if (!pinch || event.touches.length !== 2) return;
    event.preventDefault();
    session.setZoom(pinch.zoom * (spread(event.touches) / pinch.spread));
  }
  const pinchEnd = () => { pinch = null; };

  const listeners = [
    ['pointerdown', begin], ['pointermove', move], ['pointerup', end], ['pointercancel', end],
    ['click', onClick, true], ['contextmenu', onMenu],
    ['touchstart', pinchStart, { passive: true }], ['touchmove', onTouchMove, { passive: false }], ['touchend', pinchEnd], ['touchcancel', pinchEnd],
  ];
  listeners.forEach(([name, run, options]) => scroller.addEventListener(name, run, options));
  return () => {
    letGoOfHold();
    clearTimeout(drag?.menu);
    carried?.drop(false);
    listeners.forEach(([name, run, options]) => scroller.removeEventListener(name, run, options));
  };
}
