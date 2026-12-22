import { panelFrame } from '../controls.js';
import { el } from '../elementBuilder.js';
import { icon } from '../icons.js';
import { createMoveRecorder } from '../moveRecorder.js';
import { itemContext } from './panelContext.js';

const EDGE = 0.01;
const WORDS = {
  ready: ['Touch the picture and move it', 'It plays from the red line when you touch. Use two fingers to size and turn it too. Lift your finger to stop.'],
  going: ['Recording', 'Lift your finger to stop.'],
  done: ['Here is your move', 'It is made of keyframes now, so you can slide, copy or reshape them.'],
};

export function createRecordPanel(app) {
  const { store, session, notices, player } = app;
  const { id, item, localT, seekLocal } = itemContext(app);
  let from = 0;
  let recorded = null;
  const title = el('b', { className: 'record-title' });
  const detail = el('p', { className: 'hint' });
  const light = el('i', { className: 'record-light', 'aria-hidden': 'true' });
  const again = el('button', { type: 'button', className: 'soft-button', onClick() {
    if (store.project === recorded) store.undo();
    seekLocal(from); recorder.ready();
  } }, icon('undo'), 'Try again');
  const watch = el('button', { type: 'button', className: 'soft-button', onClick: replay }, icon('play'), 'Watch');
  const keep = el('button', { type: 'button', className: 'main-button', onClick: () => session.openPanel('animate') }, 'Keep it');
  const choices = el('div', { className: 'stack' }, keep, el('div', { className: 'button-pair' }, again, watch));

  function replay() { seekLocal(from); player.play({ until: player.time + item().duration - from - EDGE }); }
  function show(stage) {
    if (stage === 'going') from = localT();
    [title.textContent, detail.textContent] = WORDS[stage];
    light.className = `record-light ${stage}`;
    choices.hidden = stage !== 'done';
    if (stage !== 'done') return;
    recorded = store.project;
    replay();
  }
  const recorder = createMoveRecorder(app, id, { onChange: show, onProblem: () => notices.say('That was very short. Keep your finger down while you move it.') });
  recorder.ready();
  return {
    node: panelFrame({ title: 'Record a move', onClose: session.closePanel, body: [el('div', { className: 'record-line' }, light, title), detail, choices] }),
    refresh() {}, destroy: recorder.destroy,
  };
}
