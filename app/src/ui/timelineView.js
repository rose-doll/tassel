import { timesOfTappedBeat } from '../core/tappedBeat.js';
import { findItem, layoutClips, projectDuration, startOf } from '../core/timelineMath.js';
import { stillAt } from '../render/itemStills.js';
import { iconButton } from './controls.js';
import { cleanUp, el } from './elementBuilder.js';
import { icon } from './icons.js';
import { openKeyframeMenu } from './keyframeMenu.js';
import { tassel } from './ornaments.js';
import { createTasselSwing } from './tasselSwing.js';
import { BAR_HEIGHT, BEATS_FROM_ZOOM, paintBar } from './timelineItems.js';
import { attachTimelineGestures } from './timelineGestures.js';

const ROW_GAP = 5;
const GLIDE_MS = 260;
const RULER_HEIGHT = 36;
const RULER_STEPS = [0.5, 1, 2, 5, 10, 30, 60];
const LABEL_GAP = 58;
const ROOMY_CLIP = 72;
const NEAR_SCREENS = 2;

function assignRows(items) {
  const rowEnds = [];
  return items.map((item) => {
    let row = rowEnds.findIndex((end) => end <= item.start + 1e-3);
    if (row < 0) row = rowEnds.length;
    rowEnds[row] = item.start + item.duration;
    return { item, row };
  });
}

export function createTimelineView(app, { onAdd }) {
  const { store, player, session, media } = app;
  const ruler = el('div', { className: 'ruler' });
  const bars = el('div', { className: 'bars' });
  const track = el('div', { className: 'track' }, ruler, bars);
  const scroller = el('div', { className: 'timeline-scroll' }, track);
  const playhead = el('div', { className: 'playhead' }, tassel('playhead-tassel'));
  const add = iconButton('plus', 'Add clips', onAdd);
  add.classList.add('add-clip');
  const node = el('div', { className: 'timeline' }, scroller, playhead, add);
  const barNodes = new Map();
  const cutNodes = new Map();
  const jobs = [];
  const swing = createTasselSwing(playhead, () => scroller.scrollLeft);
  let placedScroll = 0;
  let revealed = null;
  let lineUp = null;
  let glide = 0;
  let viewWidth = 0;
  let paintedScreen = null;

  function barFor(item, lane) {
    const look = `bar ${lane} ${item.kind}`;
    if (barNodes.has(item.id) && barNodes.get(item.id).dataset.look !== look) {
      barNodes.get(item.id).remove();
      barNodes.delete(item.id);
    }
    if (!barNodes.has(item.id)) {
      const bar = el('div', { className: look, 'data-look': look, 'data-item': item.id, role: 'button', tabindex: 0 });
      barNodes.set(item.id, bar);
      bars.append(bar);
    }
    return barNodes.get(item.id);
  }

  const screenNow = () => Math.floor((player.time * session.state.zoom) / Math.max(viewWidth, 1));

  function isNear(item, start) {
    const { zoom } = session.state;
    const middle = player.time * zoom;
    const reach = NEAR_SCREENS * Math.max(viewWidth, 1);
    return (start + item.duration) * zoom > middle - reach && start * zoom < middle + reach;
  }

  function placeBar(item, lane, start, top, room) {
    const { zoom, selectedId } = session.state;
    const bar = barFor(item, lane);
    bar.style.transform = `translate(${start * zoom}px, ${top}px)`;
    bar.dataset.top = top;
    paintBar(bar, {
      item, lane, zoom, room, selected: selectedId === item.id, near: isNear(item, start),
      details: store.project.media[item.mediaId], stillOf: (localT) => stillAt({ media, project: store.project }, item, localT),
    });
  }

  function placeCut(clip, end, next) {
    if (!cutNodes.has(clip.id)) {
      const button = el('button', { type: 'button', className: 'cut', 'data-cut': clip.id }, icon('cut'));
      cutNodes.set(clip.id, button);
      bars.append(button);
    }
    const button = cutNodes.get(clip.id);
    button.style.transform = `translate(${end * session.state.zoom - 20}px, ${BAR_HEIGHT.clips / 2 - 20}px)`;
    button.setAttribute('aria-label', clip.transition ? 'Change transition' : 'Add transition');
    button.setAttribute('aria-pressed', String(session.state.cutAfterId === clip.id));
    button.classList.toggle('filled', Boolean(clip.transition));
    const { selectedId } = session.state;
    button.hidden = Boolean(selectedId) && (selectedId === clip.id || selectedId === next.id);
    button.classList.toggle('dot', Math.min(clip.duration, next.duration) * session.state.zoom < ROOMY_CLIP);
  }

  function drawRuler(duration) {
    const { zoom } = session.state;
    const beats = zoom < BEATS_FROM_ZOOM ? [] : timesOfTappedBeat(store.project.tappedBeat, duration).filter((t) => t <= duration);
    const step = RULER_STEPS.find((s) => s * zoom >= LABEL_GAP) ?? 60;
    const stamp = `${zoom}|${Math.ceil(duration / step)}|${beats.length}|${beats[0]}|${beats.at(-1)}`;
    if (ruler.dataset.stamp === stamp) return;
    ruler.dataset.stamp = stamp;
    const count = Math.ceil(duration / step) + 1;
    ruler.replaceChildren(...Array.from({ length: count }, (_, i) =>
      el('span', { style: { left: `${i * step * zoom}px` } }, `${Math.round(i * step * 10) / 10}s`)),
      ...beats.map((t) => el('b', { className: 'beat', style: { left: `${t * zoom}px` } })));
  }

  function drop(nodes, keep) {
    nodes.forEach((old, id) => {
      if (keep.has(id)) return;
      old.remove();
      nodes.delete(id);
    });
  }

  function glideIfReordered({ clips, layers, songs }) {
    const next = [...clips, ...layers, ...songs].map(({ id }) => id).join();
    if (lineUp !== null && next !== lineUp) {
      clearTimeout(glide);
      bars.classList.add('gliding');
      glide = setTimeout(() => bars.classList.remove('gliding'), GLIDE_MS);
    }
    lineUp = next;
  }

  function redraw() {
    const { project } = store;
    const { zoom } = session.state;
    glideIfReordered(project);
    const duration = projectDuration(project);
    const layout = layoutClips(project);
    paintedScreen = screenNow();
    const roomAt = (i) => (layout[i] ? layout[i].clip.duration * zoom : Infinity);
    layout.forEach(({ clip, start }, i) => placeBar(clip, 'clips', start, 0, [roomAt(i - 1), roomAt(i + 1)]));
    layout.slice(0, -1).forEach(({ clip, end }, i) => placeCut(clip, end, layout[i + 1].clip));
    let top = BAR_HEIGHT.clips + ROW_GAP;
    for (const lane of ['layers', 'songs']) {
      const rows = assignRows(project[lane]);
      const height = BAR_HEIGHT[lane] + ROW_GAP;
      rows.forEach(({ item, row }) => placeBar(item, lane, item.start, top + row * height));
      top += (Math.max(-1, ...rows.map(({ row }) => row)) + 1) * height;
    }
    const everything = [...project.clips, ...project.layers, ...project.songs];
    drop(barNodes, new Set(everything.map((item) => item.id)));
    drop(cutNodes, new Set(layout.slice(0, -1).map(({ clip }) => clip.id)));
    drawRuler(duration);
    track.style.width = `${duration * zoom}px`;
    bars.style.height = `${top + 20}px`;
    node.classList.toggle('empty', !everything.length);
    add.hidden = !project.clips.length;
    follow();
    keepLengthInView();
    reveal();
  }

  function reveal() {
    const { selectedId, cutAfterId } = session.state;
    const chosenId = selectedId ?? cutAfterId;
    const view = `${chosenId}|${scroller.clientHeight}`;
    if (view === revealed) return;
    revealed = view;
    if (!chosenId) scroller.scrollTop = 0;
    const bar = barNodes.get(chosenId);
    if (!bar) return;
    const top = Number(bar.dataset.top) + RULER_HEIGHT;
    const height = bar.offsetHeight;
    if (top - RULER_HEIGHT < scroller.scrollTop) scroller.scrollTop = top - RULER_HEIGHT;
    else if (top + height > scroller.scrollTop + scroller.clientHeight) scroller.scrollTop = top + height + ROW_GAP - scroller.clientHeight;
  }

  function follow() {
    if (screenNow() !== paintedScreen) { redraw(); return; }
    const wanted = player.time * session.state.zoom;
    if (Math.abs(scroller.scrollLeft - wanted) < 0.6) return;
    scroller.scrollLeft = wanted;
    placedScroll = scroller.scrollLeft;
  }

  function keepLengthInView() {
    const { selectedId, zoom } = session.state;
    if (!barNodes.has(selectedId) || !findItem(store.project, selectedId)) return;
    const hidden = scroller.scrollLeft - viewWidth / 2 - startOf(store.project, selectedId) * zoom;
    barNodes.get(selectedId).style.setProperty('--hidden-start', `${Math.max(0, hidden)}px`);
  }

  function onScroll() {
    swing.nudge();
    keepLengthInView();
    if (player.playing || Math.abs(scroller.scrollLeft - placedScroll) < 1.5) return;
    placedScroll = scroller.scrollLeft;
    player.seek(scroller.scrollLeft / session.state.zoom);
  }

  function onClick(event) {
    const cut = event.target.closest('[data-cut]');
    if (cut) {
      const id = cut.dataset.cut;
      session.openCut(id);
      const { item } = findItem(store.project, id);
      player.seek(startOf(store.project, id) + item.duration);
      return;
    }
    const bar = event.target.closest('[data-item]');
    const mark = event.target.closest('[data-key-time]');
    if (mark) player.seek(startOf(store.project, bar.dataset.item) + Number(mark.dataset.keyTime));
    else session.select(bar?.dataset.item ?? null);
  }

  function onKey(event) {
    if (event.key !== 'Enter' || !event.target.matches('[data-item]')) return;
    event.preventDefault();
    session.select(event.target.dataset.item);
  }

  scroller.addEventListener('keydown', onKey);
  scroller.addEventListener('scroll', onScroll, { passive: true });
  scroller.addEventListener('click', onClick);
  const sizes = new ResizeObserver(() => {
    if (viewWidth !== scroller.clientWidth) { viewWidth = scroller.clientWidth; redraw(); }
    reveal();
  });
  sizes.observe(scroller);
  jobs.push(() => sizes.disconnect(), store.subscribe(redraw), session.subscribe(redraw), player.subscribe(follow), media.onStripMended(redraw),
    attachTimelineGestures(scroller, app, {
      frame: node, clipTop: () => RULER_HEIGHT - scroller.scrollTop, rowHeight: BAR_HEIGHT.layers + ROW_GAP,
      onHoldKey: (star) => openKeyframeMenu(app, star),
    }));
  redraw();

  return { node, rulerHeight: RULER_HEIGHT, destroy: () => { clearTimeout(glide); cleanUp(jobs); swing.destroy(); } };
}
