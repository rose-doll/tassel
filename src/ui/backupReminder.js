import { BACKUP } from '../config/appConfig.js';
import { backupState, isBackupDue, notBackedUp } from '../core/backupDue.js';
import { createSignal } from '../state/changeSignal.js';
import { el } from './elementBuilder.js';

const wording = (count) => (count === 1 ? '1 edit is not backed up' : `${count} edits are not backed up`);

export function createBackupReminder({ preferences, onBackUp, clock = Date.now }) {
  const signal = createSignal();
  const title = el('b', {});
  const node = el('section', { className: 'menu-card backup-reminder', 'aria-label': 'Backup reminder', hidden: true },
    title, el('p', { className: 'hint' }, 'Without a backup, your work cannot be recovered if Tassel is deleted or this device is lost.'),
    el('div', { className: 'button-pair' },
      el('button', { type: 'button', className: 'main-button', 'data-sound': 'open', onClick: onBackUp }, 'Back up all'),
      el('button', { type: 'button', className: 'soft-button', 'data-sound': 'close', onClick: putOff }, 'Not now')));
  let projects = [];
  let isDue = false;

  function keep(next) {
    if (JSON.stringify(next) !== JSON.stringify(preferences.values.backups)) preferences.set('backups', next);
  }
  function refresh(saved = projects) {
    projects = saved;
    const state = backupState(projects, preferences.values.backups, clock());
    keep(state);
    title.textContent = wording(notBackedUp(projects, state.kept).length);
    isDue = isBackupDue(state, clock(), BACKUP.remindAfterDays);
    signal.notify();
  }
  function putOff() {
    keep({ ...preferences.values.backups, since: clock() });
    refresh();
  }
  return {
    node, refresh, subscribe: signal.subscribe,
    get isWanted() { return isDue; },
    backedUp(made) {
      const { kept, since } = preferences.values.backups;
      keep({ kept: { ...kept, ...made }, since });
      refresh();
    },
  };
}
