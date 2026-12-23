import { el } from './elementBuilder.js';
import { NOT_SAVED } from './spaceMessages.js';

const WORDS = { saved: 'Saved', saving: 'Saving', unsaved: 'Not saved. Tap to retry' };

export function createSaveStatus(autosave, notices) {
  const node = el('button', { type: 'button', className: 'save-status', onClick: () => autosave.save() });
  const refresh = (status, previous) => {
    node.textContent = WORDS[status];
    node.dataset.status = status;
    node.disabled = status !== 'unsaved';
    if (status === 'unsaved') notices.problem(NOT_SAVED);
    if (previous === 'unsaved' && status === 'saved') notices.say('Saved again.');
  };
  refresh(autosave.status);
  return { node, destroy: autosave.subscribe(refresh) };
}
