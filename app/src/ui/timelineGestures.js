import { APP } from '../config/appConfig.js';
import { moveKeysAt } from '../core/keyframes.js';
import * as edits from '../core/projectEdits.js';
import { findItem, snapPoints, snapTime, startOf } from '../core/timelineMath.js';
import { carryClip } from './clipReorder.js';

const PEEK_INSET = 0.03;
const TAP_SLOP = 4;
const HOLD_MS = 330;
const HOLD_SLOP = 8;
const HELD_STAR_SLOP = 12;
const SIDEWAYS = 14;
const SAME_TIME = 0.001;

function touchedPart(event, bar) {
  const exact = document.elementFromPoint(event.clientX, event.clientY);
  return exact && bar.contains(exact) ? exact : event.target;
}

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
    const part = touchedPart(event, bar);
    const grip = part.closest('[data-grip]')?.dataset.grip;
    const star = part.closest('[data-key-time]');
    const mode = grip ?? (star ? 'key' : lane !== 'clips' && item.id === session.state.selectedId ? 'move' : null);
    const press = { bar, item, lane, x: event.clientX, y: event.clientY, pointerId: event.pointerId, at: event.timeStamp };
    if (mode) {
      event.preventDefault();
      startDrag(press, mode, star && Number(star.dataset.keyTime));
      if (mode === 'key') drag.menu = setTimeout(liftStar, HOLD_MS, star);
    } else {
      hold = { ...press, timer: setTimeout(pickUp, HOLD_MS) };
    }
  }

  function liftStar(star) {
    if (!drag || drag.moved) return;
    drag.star = star;
    star.classList.add('lifted');
    sounds.play('snap');
    ignoreClick = true;
  }

  function keepLifted() {
    const reached = [...drag.bar.querySelectorAll('.key-mark')].find((mark) => Math.abs(Number(mark.dataset.keyTime) - drag.reached) < SAME_TIME);
    if (!reached || reached === drag.star) return;
    drag.star.classList.remove('lifted');
    reached.classList.add('lifted');
    drag.star = reached;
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
    let pixels = event.clientX - drag.x;
    const down = drag.mode === 'move' ? event.clientY - drag.y : 0;
    if (!drag.moved && Math.hypot(pixels, down) < (drag.star ? HELD_STAR_SLOP : TAP_SLOP)) return;
    if (!drag.moved && drag.star) {
      drag.x += Math.sign(pixels) * HELD_STAR_SLOP;
      pixels = event.clientX - drag.x;
    }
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
    if (drag.star) keepLifted();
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
    const { bar, id, star, moved, keyTime } = drag;
    clearTimeout(drag.menu);
    bar.classList.remove('dragging');
    star?.classList.remove('lifted');
    drag = null;
    store.endStep();
    player.peek(null);
    if (ignoreClick) session.select(id);
    if (star && !moved && event.type === 'pointerup') onHoldKey({ id, t: keyTime });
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
    if (drag && !drag.moved) { clearTimeout(drag.menu); drag.star?.classList.remove('lifted'); drag = null; }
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
