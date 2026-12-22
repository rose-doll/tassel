import { test, same } from './testRunner.js';
import { slider } from '../src/ui/controls.js';

function createTouched() {
  let value = 0.25;
  const written = [];
  let finished = 0;
  const { node, refresh } = slider({ label: 'Across', min: 0, max: 1, read: () => value, write(next) { value = next; written.push(next); refresh(); }, done() { finished += 1; } });
  const input = node.querySelector('input');
  const point = (type, clientX, clientY, pointerType = 'touch') => input.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerType, bubbles: true }));
  const say = (type, to) => { if (to !== undefined) input.value = to; input.dispatchEvent(new Event(type, { bubbles: true })); };
  return { input, point, say, written, get finished() { return finished; } };
}

test('scrolling a panel from a slider changes nothing', () => {
  const touched = createTouched();
  touched.point('pointerdown', 50, 50);
  touched.say('input', 0.9);
  touched.point('pointermove', 52, 40);
  touched.point('pointercancel', 52, 30);
  touched.say('change');
  same([touched.written, touched.input.value, touched.finished], [[], '0.25', 0]);
});
test('a tap on a slider and a sideways drag still change it', () => {
  const tapped = createTouched();
  tapped.point('pointerdown', 50, 50);
  tapped.say('input', 0.9);
  tapped.point('pointerup', 51, 50);
  tapped.say('change');
  same([tapped.written, tapped.finished], [[0.9], 1]);
  const dragged = createTouched();
  dragged.point('pointerdown', 50, 50);
  dragged.say('input', 0.5);
  dragged.point('pointermove', 60, 52);
  dragged.say('input', 0.6);
  dragged.point('pointerup', 60, 52);
  dragged.say('change');
  same([dragged.written, dragged.finished], [[0.5, 0.6], 1]);
});
test('a mouse and the arrow keys move a slider at once, also after a scroll', () => {
  const touched = createTouched();
  touched.point('pointerdown', 50, 50);
  touched.point('pointercancel', 50, 20);
  touched.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  touched.say('input', 0.3);
  touched.point('pointerdown', 50, 50, 'mouse');
  touched.say('input', 0.4);
  same(touched.written, [0.3, 0.4]);
});
