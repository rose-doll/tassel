import { BACKUP_ENDING, BACKUP_TYPE } from '../storage/backupFile.js';
import { backUp, restore } from '../storage/editBackup.js';
import { bringBackChoices } from '../state/choiceBackup.js';
import { iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { fileNameOf, handOffButtons } from './fileHandOff.js';
import { pickFiles } from './filePicker.js';
import { closeSoftly } from './motion.js';

const URL_LIFETIME_MS = 60000;
const megabytes = (bytes) => (bytes < 1e6 ? 'Less than 1 MB' : `${Math.round(bytes / 1e6)} MB`);

export async function openBackup({ ids, name, choices, notices, onBackedUp }) {
  notices.busy('Making your backup');
  let made;
  try {
    made = await backUp(ids, choices);
  } catch (error) {
    console.error(error);
    notices.problem(error.name === 'BackupProblem' ? error.message : 'The backup could not be made. Your edits have not changed. Try one edit at a time.');
    return;
  } finally {
    notices.busy(null);
  }
  const file = new File([made.file], fileNameOf(name, BACKUP_ENDING), { type: BACKUP_TYPE });
  const url = URL.createObjectURL(file);
  const close = () => closeSoftly(dialog);
  const onKept = () => { onBackedUp(made.kept); close(); };
  const isWhole = !made.leftOut.length && !made.unreadable.length;
  const title = isWhole ? 'Backup ready' : 'Backup not complete';
  const dialog = el('dialog', { className: 'save-dialog', 'aria-label': title }, el('div', { className: 'save-body' },
    el('header', {}, el('h2', {}, title), iconButton('close', 'Close', close)),
    el('p', {}, `${megabytes(file.size)}. Keep a copy on another device too. To restore it, tap "Open a backup" in Tassel.`),
    made.leftOut.length ? el('p', { className: 'hint' }, `Damaged, so not included: ${made.leftOut.join(', ')}.`) : '',
    made.unreadable.length ? el('p', { className: 'hint' }, `Could not be read, so not included: ${made.unreadable.join(', ')}. Close and reopen Tassel, then try again.`) : '',
    made.missing.length ? el('p', { className: 'hint' }, `Not on this device, so not included: ${made.missing.join(', ')}.`) : '',
    ...handOffButtons({ file, url, appleLabel: 'Save to Files or share', notices, onKept, onShared: onKept })));
  dialog.addEventListener('close', () => { setTimeout(URL.revokeObjectURL, URL_LIFETIME_MS, url); dialog.remove(); });
  showDialog(dialog);
}

export async function openRestore({ notices, preferences }) {
  const [file] = await pickFiles('', false);
  if (!file) return;
  notices.busy('Opening your backup');
  let added = false;
  try {
    const { names, leftOut, isFull } = await restore(file, (at, total) => notices.busy(total > 1 ? `Bringing back ${at} of ${total}` : 'Bringing back your edit'),
      (choices) => { added = bringBackChoices(preferences, choices); },
      () => notices.busy('Waiting for another window to finish opening a backup'));
    const also = added ? ' Your favourites and saved looks were added too.' : '';
    const back = names.length > 1 ? `${names.length} edits are back.` : `"${names[0]}" is back.`;
    if (leftOut.length) notices.problem(`${back} ${isFull ? 'Not enough space on this device for' : 'Could not be opened'}: ${leftOut.join(', ')}.`);
    else notices.say(`${back}${also}`);
  } catch (error) {
    console.error(error);
    notices.problem(error.name === 'BackupProblem' ? error.message
      : error.name === 'QuotaExceededError' ? 'This device does not have enough space for that backup.' : 'That backup could not be opened. Try again.');
  } finally {
    notices.busy(null);
  }
}
