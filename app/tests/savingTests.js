import { createProject } from '../src/core/projectModel.js';
import { createPreferences } from '../src/state/preferences.js';
import { createAutosave } from '../src/storage/autosave.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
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
report();
