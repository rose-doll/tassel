import { snapCutsToBeats } from '../../core/projectEdits.js';
import { beatTimes, mainEnd } from '../../core/timelineMath.js';
import { el } from '../elementBuilder.js';

export function createBeatSnapButton({ store, notices }) {
  return el('button', { type: 'button', className: 'main-button', onClick() {
    if (!mainEnd(store.project)) { notices.problem('Add some clips first, then put their cuts on the beat.'); return; }
    if (!beatTimes(store.project).length) { notices.problem('There are no beats yet. Tap along to make some.'); return; }
    const next = snapCutsToBeats(store.project);
    if (next === store.project) { notices.say('Every cut near a beat is already on it.'); return; }
    store.apply(() => next);
    notices.say('Cuts near a beat are now on it. Undo puts them back.');
  } }, 'Put cuts on the beat');
}
