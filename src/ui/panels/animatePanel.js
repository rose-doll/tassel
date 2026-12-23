import {
  applyMotionPreset, canRepeat, clearKeys, isAnimated, keyAt, keySpan, moveCoversHers, segmentAt, setEveryEase, setSegmentEase, setValue, valueAt, visibleKeys, withRepeat,
} from '../../core/keyframes.js';
import { REPEATS } from '../../config/danceMoves.js';
import { chips, iconButton, panelFrame, slider, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';
import { copyCurve, copyFrom, pasteOnto, tapStar } from '../keyframeMenu.js';
import { createCurveEditor } from './curveEditor.js';
import { createMoveTiles } from './moveTiles.js';
import { itemContext, percent } from './panelContext.js';

const TABS = [{ id: 'moves', label: 'Moves' }, { id: 'keys', label: 'Keyframes' }, { id: 'curve', label: 'Curve' }];
const PROPERTIES = [
  { id: 'position', label: 'Position' }, { id: 'scale', label: 'Size' }, { id: 'rotation', label: 'Rotation' }, { id: 'opacity', label: 'Opacity' },
];
const SLIDERS = {
  position: [{ label: 'Across', part: 0, min: -1.5, max: 1.5, rest: 0, format: percent }, { label: 'Down', part: 1, min: -1.5, max: 1.5, rest: 0, format: percent }],
  scale: [{ label: 'Size', part: 0, min: 0.02, max: 4, format: percent }],
  rotation: [{ label: 'Rotation', part: 0, min: -360, max: 360, rest: 0, step: 1, format: (v) => `${Math.round(v)}°` }],
  opacity: [{ label: 'Opacity', part: 0, min: 0, max: 1, format: percent }],
};
const JUMP_SLACK = 0.02;

export function createAnimatePanel(app) {
  const context = itemContext(app);
  const { item, localT, change, done, seekLocal, playItem } = context;
  const { session, player, notices } = app;
  const property = () => session.state.property;
  const moment = (prop = property()) => context.moment(prop);
  let tab = Object.values(item().keys).some((keys) => keys.length) ? 'keys' : 'moves';

  const tiles = createMoveTiles(app, item(), (preset) => {
    const coversHers = moveCoversHers(item(), preset);
    change((it) => applyMotionPreset(it, preset));
    session.setProperty(Object.keys(preset.tracks)[0]);
    if (coversHers) notices.say('This move replaced your own keyframes there. Undo brings them back.');
    playItem();
  });
  const record = el('button', { type: 'button', className: 'soft-button record-button', onClick: () => session.openPanel('record') }, icon('record'), 'Record a move with your finger');
  const repeat = chips({ options: REPEATS, className: 'scrolling', read: () => item()?.repeat ?? REPEATS[0].id, choose(id) {
    change((it) => withRepeat(it, id === REPEATS[0].id ? null : id));
    if (id === 'loop' && keySpan(item()).length > item().duration - 0.1) notices.say('This move already fills the whole clip. Slide its stars closer together to repeat it.');
    playItem();
  } });
  const together = el('button', { type: 'button', className: 'soft-button', onClick() { change((it) => ({ ...it, straight: undefined })); playItem(); } }, 'Repeat the other moves too');
  const repeatRow = el('div', { className: 'labelled' }, el('span', {}, 'Repeat'), repeat.node, together);
  const moves = el('div', { className: 'move-grid' }, tiles.buttons, el('button', {
    type: 'button', className: 'chip quiet', onClick: () => change((it) => clearKeys(it)),
  }, 'No movement'));

  const keyButton = iconButton('key', 'Add or remove keyframe', () => {
    if (player.playing) player.pause();
    tapStar(app, context.id, localT(), property());
  });
  keyButton.classList.add('key-button');
  function jump(direction) {
    const times = visibleKeys(item(), property()).map((key) => key.t);
    const now = localT();
    const target = direction > 0 ? times.find((t) => t > now + JUMP_SLACK) : times.findLast((t) => t < now - JUMP_SLACK);
    if (target !== undefined) seekLocal(target);
  }
  const keyRow = el('div', { className: 'key-row' },
    iconButton('copy', 'Copy these keyframes', () => copyFrom(app, context.id, keyAt(item(), property(), localT()) ? localT() : null)),
    iconButton('previous', 'Previous keyframe', () => jump(-1)), keyButton, iconButton('next', 'Next keyframe', () => jump(1)),
    iconButton('paste', 'Paste keyframes at the red line', () => pasteOnto(app, context.id)));
  const properties = chips({ options: PROPERTIES, read: property, choose: session.setProperty, className: 'even' });
  const sliderSets = Object.fromEntries(Object.entries(SLIDERS).map(([prop, list]) => [prop, list.map((config) => slider({
    ...config, done,
    read: () => valueAt(item(), prop, moment(prop))[config.part],
    write: (value) => change((it) => {
      const next = [...valueAt(it, prop, moment(prop))];
      next[config.part] = value;
      return setValue(it, prop, moment(prop), next);
    }, `value-${prop}-${config.part}`),
  }))]));
  const blur = toggle({ label: 'Motion blur', read: () => item()?.motionBlur > 0, write: (on) => change((it) => ({ ...it, motionBlur: on ? 1 : 0 })) });
  const hint = el('p', { className: 'hint' });
  const keysTab = el('div', {}, keyRow, Object.values(sliderSets).flat().map((control) => control.node), hint, blur.node);

  const segment = () => segmentAt(item(), property(), moment());
  const curve = createCurveEditor({
    read: () => segment()?.from.ease,
    write: (ease, step) => change((it) => setSegmentEase(it, property(), segment().index, ease), step),
    done,
  });
  const everyCurve = el('button', { type: 'button', className: 'soft-button', onClick: () => {
    change((it) => setEveryEase(it, property(), segment().from.ease));
    notices.say('Every move of this kind now uses this curve.');
  } }, 'Use for all these moves');
  const takeCurve = el('button', { type: 'button', className: 'soft-button', onClick: () => copyCurve(app, segment().from.ease) }, 'Copy curve');
  const putCurve = el('button', { type: 'button', className: 'soft-button', onClick() {
    change((it) => setSegmentEase(it, property(), segment().index, app.keyClipboard.curve));
    playItem();
  } }, 'Paste curve');
  const curveButtons = el('div', { className: 'button-pair' }, takeCurve, putCurve);
  const noCurve = el('p', { className: 'hint' }, 'Put the red line between two keyframes to shape how it speeds up and slows down.');
  const curveTab = el('div', { className: 'stack' }, curve.node, curveButtons, everyCurve, noCurve);

  function findMovement() {
    if (segment()) return;
    const moving = PROPERTIES.find(({ id }) => segmentAt(item(), id, moment(id)));
    if (moving) session.setProperty(moving.id);
  }
  const tabs = chips({ options: TABS, read: () => tab, choose: (id) => { tab = id; if (id === 'curve') findMovement(); refresh(); node.querySelector('.panel-body').scrollTop = 0; }, className: 'tabs' });

  function refresh() {
    if (!item()) return;
    tabs.refresh();
    tiles.refresh(item().move?.props.length ? item().move.id : null);
    moves.hidden = tab !== 'moves';
    record.hidden = tab !== 'moves';
    repeatRow.hidden = tab === 'curve' || !canRepeat(item());
    repeat.refresh();
    together.hidden = !item().repeat || !PROPERTIES.some(({ id }) => isAnimated(item(), id) && item().straight?.includes(id));
    keysTab.hidden = tab !== 'keys';
    curveTab.hidden = tab !== 'curve';
    properties.node.hidden = tab === 'moves';
    properties.refresh();
    const prop = property();
    for (const [name, controls] of Object.entries(sliderSets)) {
      controls.forEach((control) => { control.node.hidden = name !== prop; control.refresh(); });
    }
    const animated = isAnimated(item(), prop);
    keyButton.setAttribute('aria-pressed', String(Boolean(keyAt(item(), prop, localT()))));
    hint.textContent = prop === 'rotation' ? 'Drag the gold dot to choose the point the picture turns around.' : animated && Math.abs(moment() - localT()) > JUMP_SLACK
      ? 'This move repeats, so changes here show in every repeat.' : animated
      ? 'Move the red line, then change the value. A keyframe is added for you.'
      : 'Tap the star to start animating from here.';
    blur.refresh();
    const between = tab === 'curve' && segment();
    curve.node.hidden = !between;
    everyCurve.hidden = !between;
    curveButtons.hidden = !between;
    putCurve.hidden = !app.keyClipboard.curve;
    noCurve.hidden = Boolean(between);
    if (between) curve.refresh();
  }
  const node = panelFrame({ title: 'Animate', extra: tabs.node, onClose: session.closePanel, body: [record, properties.node, repeatRow, moves, keysTab, curveTab] });
  const unsubscribe = [session.subscribe(refresh), app.keyClipboard.subscribe(refresh)];
  refresh();
  return { node, refresh, destroy() { unsubscribe.forEach((off) => off()); tiles.destroy(); curve.destroy(); } };
}
