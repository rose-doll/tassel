import { APP, ASPECTS } from '../config/appConfig.js';
import { createProject } from '../core/projectModel.js';
import { choicesToBackUp } from '../state/choiceBackup.js';
import { projectDatabase } from '../storage/projectDatabase.js';
import { el } from './elementBuilder.js';
import { eyepatch, tassel } from './ornaments.js';
import { icon } from './icons.js';
import { openCredits } from './creditsDialog.js';
import { openBackup, openRestore } from './backupDialog.js';
import { createBackupReminder } from './backupReminder.js';
import { createHomeScreenAdvice } from './homeScreenAdvice.js';
import { actionCard, createMenuCards } from './menuCards.js';
import { createProjectCard } from './projectCard.js';
import { staysAwake } from './screenAwake.js';
import { aspectIcon, tapSoundButton } from './controls.js';

const FRAME_SIZE = 76;

export async function createHomeScreen({ onOpen, onReopen, notices, preferences, update, install }) {
  const list = el('div', { className: 'project-list' });
  let projects = [];

  const nextName = () => `Edit ${1 + Math.max(0, ...projects.map(({ name }) => Number(/^Edit (\d+)$/.exec(name)?.[1] ?? 0)))}`;

  const backUpAll = () => openBackup({ ids: projects.map(({ id }) => id), name: 'All my edits', choices: choicesToBackUp(preferences), notices, onBackedUp: reminder.backedUp });
  const reminder = createBackupReminder({ preferences, onBackUp: backUpAll });
  const cards = createMenuCards([
    { source: update, node: actionCard({ label: 'Update', title: 'A new version is ready.', button: 'Update', onPress: update.switchNow }) },
    { source: reminder, node: reminder.node },
    createHomeScreenAdvice(),
    { source: install, node: actionCard({ label: 'Install', title: 'Install Tassel on this device.', button: 'Install', onPress: install.accept }) },
  ]);

  const card = (project) => createProjectCard(project, {
    onReopen, notices, onChange: refresh, onBackedUp: reminder.backedUp, takenNames: () => projects.map(({ name }) => name),
  });

  const everything = el('button', { type: 'button', className: 'soft-button', 'data-sound': 'open', onClick: backUpAll }, 'Back up all');
  const bringBack = el('button', { type: 'button', className: 'soft-button', 'data-sound': 'open', onClick: async () => { await openRestore({ notices, preferences }); await refresh(); } }, 'Open a backup');

  async function refresh() {
    const saved = await projectDatabase.listProjects().catch(() => null);
    projects = saved ?? [];
    if (saved) reminder.refresh(saved); else notices.say('Saved edits could not be opened. Private browsing may be on.');
    everything.hidden = !projects.length;
    list.replaceChildren(...(projects.length ? projects.map(card)
      : [el('div', { className: 'empty-shelf' }, eyepatch(), el('b', {}, 'Nothing here yet'),
        el('p', { className: 'hint' }, 'Choose a size to start your first edit.'))]));
  }

  await refresh();
  projectDatabase.spaceIsLow().then((low) => { if (low) notices.say('This device is almost full. Delete old edits to free some space.'); });
  const start = (aspect) => {
    projectDatabase.keepSafe();
    onOpen(createProject(nextName(), aspect.id));
  };
  const node = el('main', { className: 'home' },
    el('div', { className: 'earrings' }, tassel('earring'), tassel('earring')),
    el('h1', {}, APP.name),
    tapSoundButton(preferences),
    el('h2', {}, 'New edit'),
    el('div', { className: 'shape-row' }, ASPECTS.map((aspect) => el('button', { type: 'button', className: 'shape', onClick: () => start(aspect) },
      aspectIcon(aspect.ratio, FRAME_SIZE, icon('plus')), el('span', {}, aspect.label), el('small', {}, aspect.id)))),
    el('div', { className: 'shelf-top' }, el('h2', {}, 'Your edits'), eyepatch()), cards.nodes, list,
    el('footer', { className: 'safe-keeping' }, el('p', { className: 'hint' }, 'Your edits are saved only on this device. Deleting Tassel deletes them too, so back up the ones you want to keep.'),
      el('p', { className: 'hint' }, staysAwake()
        ? 'The screen stays on while Tassel is open. Lock your phone when you finish, to save battery.'
        : 'Your screen may turn off while you work. Update to iOS 18.4 or newer so Tassel can keep it on.'),
      el('div', { className: 'button-pair' }, everything, bringBack),
      el('button', { type: 'button', className: 'credits-link', 'data-sound': 'open', onClick: () => openCredits() }, 'Licences')));
  return { node, destroy: cards.destroy };
}
