import { createSignal } from '../state/changeSignal.js';
import { closeSoftly } from './motion.js';

const shown = [];
const signal = createSignal();

export const onDialogChange = signal.subscribe;
const topDialog = () => shown.filter((dialog) => dialog.open).at(-1);
export const hasDialog = () => Boolean(topDialog());

export function showDialog(dialog) {
  dialog.setAttribute('closedby', 'none');
  dialog.addEventListener('close', () => {
    shown.splice(shown.indexOf(dialog), 1);
    signal.notify();
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
  shown.push(dialog);
  signal.notify();
}

export function stepBackFromDialog() {
  const top = topDialog();
  if (!top) return false;
  if (top.dispatchEvent(new Event('cancel', { cancelable: true }))) closeSoftly(top);
  return true;
}

export function attachEscapeKey(page = document) {
  if (!('closedBy' in HTMLDialogElement.prototype)) return () => {};
  const onKey = (event) => { if (event.key === 'Escape' && stepBackFromDialog()) event.preventDefault(); };
  page.addEventListener('keydown', onKey);
  return () => page.removeEventListener('keydown', onKey);
}
