import { BACKUP_ENDING, BACKUP_TYPE } from '../storage/backupFile.js';
import { backUp, restore } from '../storage/editBackup.js';
import { iconButton } from './controls.js';
import { el } from './elementBuilder.js';
import { fileNameOf, handOffButtons } from './fileHandOff.js';
import { pickFiles } from './filePicker.js';
import { closeSoftly } from './motion.js';

const URL_LIFETIME_MS = 60000;
const megabytes = (bytes) => (bytes < 1e6 ? 'Less than 1 MB' : `${Math.round(bytes / 1e6)} MB`);

export async function openBackup({ ids, name, notices }) {
  notices.busy('Making your backup');
  let made;
  try {
    made = await backUp(ids);
  } catch (error) {
    console.error(error);
    notices.problem('The backup could not be made. Your edits are safe. Try one edit at a time.');
    return;
  } finally {
    notices.busy(null);
  }
  const file = new File([made.file], fileNameOf(name, BACKUP_ENDING), { type: BACKUP_TYPE });
  const url = URL.createObjectURL(file);
  const close = () => closeSoftly(dialog);
  const dialog = el('dialog', { className: 'save-dialog', 'aria-label': 'Backup ready' }, el('div', { className: 'save-body' },
    el('header', {}, el('h2', {}, 'Backup ready'), iconButton('close', 'Close', close)),
    el('p', {}, `${megabytes(file.size)}. Keep it in Files or on another device. Open it from Tassel to get your work back.`),
    made.missing.length ? el('p', { className: 'hint' }, `Not on this device, so not included: ${made.missing.join(', ')}.`) : '',
    ...handOffButtons({ file, url, shareLabel: 'Save to Files or share', notices, onKept: close })));
  dialog.addEventListener('close', () => { setTimeout(URL.revokeObjectURL, URL_LIFETIME_MS, url); dialog.remove(); });
  document.body.append(dialog);
  dialog.showModal();
}

export async function openRestore(notices) {
  const [file] = await pickFiles('', false);
  if (!file) return false;
  notices.busy('Opening your backup');
  try {
    const names = await restore(file, (at, total) => notices.busy(total > 1 ? `Bringing back ${at} of ${total}` : 'Bringing back your edit'));
    notices.say(names.length > 1 ? `${names.length} edits are back.` : `"${names[0]}" is back.`);
    return true;
  } catch (error) {
    console.error(error);
    notices.problem(error.name === 'BackupProblem' ? error.message
      : error.name === 'QuotaExceededError' ? 'This device does not have enough space for that backup.' : 'That backup could not be opened. Try again.');
    return false;
  } finally {
    notices.busy(null);
  }
}
