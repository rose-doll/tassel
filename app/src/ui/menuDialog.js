import { iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { icon } from './icons.js';
import { closeSoftly } from './motion.js';

export function openMenu({ label, heading, actions, className = '' }) {
  return new Promise((resolve) => {
    let choice = null;
    let pressedHere = false;
    const isLeftoverPress = (event) => event.detail > 0 && !pressedHere;
    const choose = (picked) => { choice = picked; closeSoftly(dialog); };
    const rows = actions.map((action) => el('button', { type: 'button', className: 'menu-row', 'data-sound': action.sound ?? null, onClick(event) { if (!isLeftoverPress(event)) choose(action.id); } },
      icon(action.icon), el('span', {}, action.label)));
    const dialog = el('dialog', { className: `save-dialog menu ${className}`, 'aria-label': label }, el('div', { className: 'save-body' },
      el('header', {}, heading ?? el('h2', {}, label), iconButton('check', 'Done', () => choose(null), { 'data-sound': 'close' })), rows));
    dialog.addEventListener('pointerdown', () => { pressedHere = true; }, true);
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); choose(null); });
    dialog.addEventListener('close', () => { resolve(choice); dialog.remove(); });
    dialog.addEventListener('keydown', (event) => { if (event.key === 'Enter' && event.target.matches('input')) { event.preventDefault(); choose(null); } });
    showDialog(dialog);
    document.activeElement?.blur();
  });
}
