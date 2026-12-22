import { iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { closeSoftly } from './motion.js';

const ZOOM = { least: 1, most: 8 };
const MARGIN = 14;

export function openPictureDesk({ title, picture, ratio, tools, onFinger = null, onDone, mayLeave = async () => true, onClosed = () => {} }) {
  const sheet = el('div', { className: 'desk-sheet' }, picture);
  const table = el('div', { className: 'desk-table' }, sheet);
  const leave = async () => { if (await mayLeave()) closeSoftly(dialog); };
  let finishing = false;
  async function finish() {
    if (finishing) return;
    finishing = true;
    try { if ((await onDone()) !== false) closeSoftly(dialog); } finally { finishing = false; }
  }
  const dialog = el('dialog', { className: 'desk', 'aria-label': title },
    el('header', {}, iconButton('close', 'Close without changing anything', leave, { 'data-sound': 'close' }), el('h2', {}, title), iconButton('check', 'Done', finish, { 'data-sound': 'close' })),
    table, el('div', { className: 'desk-tools' }, tools));
  const fingers = new Map();
  let view = { zoom: 1, x: 0, y: 0 };
  let pinch = null;
  let drawing = null;

  function place() {
    sheet.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
    sheet.style.setProperty('--desk-zoom', view.zoom);
  }
  function fit() {
    const [roomX, roomY] = [table.clientWidth - MARGIN * 2, table.clientHeight - MARGIN * 2];
    const width = Math.max(1, Math.min(roomX, roomY * ratio));
    Object.assign(sheet.style, { width: `${width}px`, height: `${width / ratio}px` });
  }
  const pointOf = ({ x, y }) => {
    const box = sheet.getBoundingClientRect();
    return { x: (x - box.left) / box.width, y: (y - box.top) / box.height };
  };
  const spread = () => {
    const [a, b] = [...fingers.values()];
    const box = table.getBoundingClientRect();
    return { size: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1), x: (a.x + b.x) / 2 - box.left - box.width / 2, y: (a.y + b.y) / 2 - box.top - box.height / 2 };
  };
  const kept = (n, side, zoom) => Math.min(Math.max(n, (-side * zoom) / 2), (side * zoom) / 2);

  function onDown(event) {
    if (!onFinger || fingers.size >= 2) return;
    table.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2) {
      if (drawing !== null) onFinger('cancel');
      drawing = null;
      pinch = { from: spread(), view };
      return;
    }
    drawing = event.pointerId;
    onFinger('down', pointOf({ x: event.clientX, y: event.clientY }));
  }
  function onMove(event) {
    if (!fingers.has(event.pointerId)) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch && fingers.size === 2) {
      const now = spread();
      const zoom = Math.min(Math.max((pinch.view.zoom * now.size) / pinch.from.size, ZOOM.least), ZOOM.most);
      const grown = zoom / pinch.view.zoom;
      view = {
        zoom,
        x: zoom === 1 ? 0 : kept(now.x - (pinch.from.x - pinch.view.x) * grown, sheet.clientWidth, zoom),
        y: zoom === 1 ? 0 : kept(now.y - (pinch.from.y - pinch.view.y) * grown, sheet.clientHeight, zoom),
      };
      place();
    } else if (drawing === event.pointerId) {
      const passed = event.getCoalescedEvents?.() ?? [];
      (passed.length ? passed : [event]).forEach(({ clientX, clientY }) => onFinger('move', pointOf({ x: clientX, y: clientY })));
    }
  }
  function onUp(event) {
    if (!fingers.delete(event.pointerId)) return;
    pinch = null;
    if (drawing !== event.pointerId) return;
    drawing = null;
    onFinger(event.type === 'pointercancel' ? 'cancel' : 'up', pointOf({ x: event.clientX, y: event.clientY }));
  }
  function onWheel(event) {
    if (!onFinger) return;
    event.preventDefault();
    const zoom = Math.min(Math.max(view.zoom * Math.exp(-event.deltaY / 400), ZOOM.least), ZOOM.most);
    view = zoom === 1 ? { zoom, x: 0, y: 0 } : { ...view, zoom };
    place();
  }

  table.addEventListener('pointerdown', onDown);
  table.addEventListener('pointermove', onMove);
  table.addEventListener('pointerup', onUp);
  table.addEventListener('pointercancel', onUp);
  table.addEventListener('wheel', onWheel, { passive: false });
  const room = new ResizeObserver(fit);
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); leave(); });
  dialog.addEventListener('close', () => { room.disconnect(); dialog.remove(); onClosed(); });
  showDialog(dialog);
  document.activeElement?.blur();
  fit();
  room.observe(table);
  return { sheet, get zoom() { return view.zoom; } };
}
