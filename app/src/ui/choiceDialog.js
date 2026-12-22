import { el } from './elementBuilder.js';
import { closeSoftly } from './motion.js';

export function askBeforeLosing({ title, detail, keep, lose }) {
  return new Promise((resolve) => {
    const dialog = el('dialog', { className: 'save-dialog', 'aria-label': title }, el('div', { className: 'save-body' },
      el('h2', {}, title), el('p', {}, detail),
      el('button', { type: 'button', className: 'main-button', 'data-sound': 'close', onClick: () => closeSoftly(dialog, 'keep') }, keep),
      el('button', { type: 'button', className: 'soft-button delete-button', 'data-sound': 'remove', onClick: () => closeSoftly(dialog, 'lose') }, lose)));
    dialog.addEventListener('close', () => { resolve(dialog.returnValue === 'lose'); dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
  });
}
