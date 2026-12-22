import { el } from './elementBuilder.js';

const WORDS = { saved: 'Saved', saving: 'Saving', unsaved: 'Not saved. Tap to retry' };

export function createSaveStatus(autosave, notices) {
  const node = el('button', { type: 'button', className: 'save-status', onClick: () => autosave.save() });
  const refresh = (status, previous) => {
    node.textContent = WORDS[status];
    node.dataset.status = status;
    node.disabled = status !== 'unsaved';
    if (status === 'unsaved') notices.problem('Your edit is not saved. This device may be full. Stay here while you free some space.');
    if (previous === 'unsaved' && status === 'saved') notices.say('Saved again.');
  };
  refresh(autosave.status);
  return { node, destroy: autosave.subscribe(refresh) };
}
