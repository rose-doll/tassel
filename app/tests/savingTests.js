import { backupState } from '../src/core/backupDue.js';
import { createProject } from '../src/core/projectModel.js';
import { createPreferences } from '../src/state/preferences.js';
import { createAutosave } from '../src/storage/autosave.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
import { createBackupReminder } from '../src/ui/backupReminder.js';
import { createNotices } from '../src/ui/notices.js';
import { same, test, report } from './testRunner.js';

test('an edit is saved even when its cover cannot be drawn', async () => {
  const project = { ...createProject('Test: cover fails', '9:16'), cover: 'old' };
  const autosave = createAutosave({ project, subscribe: () => () => {} }, () => { throw new Error('no picture'); });
  const worked = await autosave.save();
  autosave.stop();
  const kept = await projectDatabase.loadProject(project.id);
  await projectDatabase.deleteProject(project);
  same([worked, kept?.cover], [true, 'old']);
});
test('a choice in one window never undoes a choice from another', () => {
  const before = localStorage.getItem('tassel-preferences');
  try {
    const [one, two] = [createPreferences(), createPreferences()];
    one.set('looks', [{ id: 'x' }]);
    two.set('tapSounds', false);
    same([two.values.looks.length, JSON.parse(localStorage.getItem('tassel-preferences')).looks.length], [1, 1]);
  } finally {
    if (before === null) localStorage.removeItem('tassel-preferences'); else localStorage.setItem('tassel-preferences', before);
  }
});
test('the busy cover switches off the dialog it covers, and messages move with the dialog', async () => {
  const host = document.createElement('div');
  const button = document.createElement('button');
  const dialog = document.createElement('dialog');
  dialog.append(button);
  document.documentElement.append(host, dialog);
  const notices = createNotices(host, { play() {} });
  dialog.showModal();
  notices.busy('Working');
  notices.say('Hello');
  const during = [button.inert, dialog.querySelectorAll('.busy, .notice').length];
  notices.busy(null);
  const after = button.inert;
  const closed = new Promise((resolve) => { dialog.addEventListener('close', resolve, { once: true }); });
  dialog.close();
  await closed;
  const home = host.querySelectorAll('.busy, .notice').length;
  notices.destroy();
  host.remove();
  dialog.remove();
  same([during, after, home], [[true, 2], false, 2]);
});
test('a damaged reminder value is replaced, not trusted', () => {
  const edit = { id: 'a', updatedAt: 5 };
  const odd = [null, undefined, 7, 'x', {}, { kept: null }, { kept: 4, since: 'x' }, { since: NaN }];
  same(odd.map((saved) => backupState([edit], saved, 100)), odd.map(() => ({ kept: {}, since: 100 })));
  same(backupState([edit], { kept: { a: 9 }, since: 40 }, 100), { kept: { a: 9 }, since: 40 });
});
test('a backup reminder shows after a week, and only while something is not backed up', () => {
  const DAY = 86400000;
  let now = 1000 * DAY;
  const values = { backups: { kept: {}, since: null } };
  const preferences = { values, set(name, value) { values[name] = value; } };
  const reminder = createBackupReminder({ preferences, onBackUp() {}, clock: () => now });
  const title = () => (reminder.node.hidden ? 'hidden' : reminder.node.querySelector('b').textContent);
  const edits = [{ id: 'a', updatedAt: now - DAY }, { id: 'b', updatedAt: now - DAY }];
  const seen = [];
  const look = (saved = edits) => { reminder.refresh(saved); seen.push(title()); };
  look();
  now += 6 * DAY; look();
  now += DAY; look();
  [...reminder.node.querySelectorAll('button')].at(-1).click(); seen.push(title());
  now += 7 * DAY; look();
  reminder.backedUp({ a: edits[0].updatedAt }); seen.push(title());
  reminder.backedUp({ b: edits[1].updatedAt }); seen.push(title());
  now += 30 * DAY; look();
  edits[0] = { id: 'a', updatedAt: now }; look();
  now += 7 * DAY; look();
  look([edits[1]]);
  same(seen, ['hidden', 'hidden', '2 edits are not backed up', 'hidden', '2 edits are not backed up', '1 edit is not backed up',
    'hidden', 'hidden', 'hidden', '1 edit is not backed up', 'hidden']);
  same(values.backups, { kept: { b: edits[1].updatedAt }, since: null });
});
report();
