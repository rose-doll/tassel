import { copyOfProject } from '../core/projectModel.js';
import { holdEdit } from '../storage/editLock.js';
import { sweepMedia } from '../storage/mediaSweep.js';
import { projectDatabase } from '../storage/projectDatabase.js';
import { openBackup } from './backupDialog.js';
import { askBeforeLosing } from './choiceDialog.js';
import { iconButton } from './controls.js';
import { el } from './elementBuilder.js';
import { attachLongPress } from './longPress.js';
import { leaveSoftly } from './motion.js';
import { eyepatch } from './ornaments.js';
import { openProjectMenu } from './projectMenu.js';

export function createProjectCard(project, { onReopen, onChange, onBackedUp, takenNames, notices }) {
  async function whileHeld(change) {
    const release = await holdEdit(project.id);
    if (!release) { notices.problem('This edit is open in another window. Close it there first.'); return; }
    try {
      await change();
    } catch (error) {
      console.error(error);
      notices.problem('That did not work. Your edit is unchanged. Try again.');
    } finally {
      await release();
    }
  }

  const rename = (name) => whileHeld(async () => {
    const saved = await projectDatabase.loadProject(project.id);
    if (saved) await projectDatabase.saveProject({ ...saved, name });
  });

  async function duplicate() {
    try {
      const saved = await projectDatabase.loadProject(project.id);
      if (!saved) { notices.problem('That edit was deleted in another window.'); return; }
      const copy = copyOfProject(saved, takenNames());
      await projectDatabase.saveProject(copy);
      notices.say(`"${copy.name}" is ready.`);
    } catch (error) {
      console.error(error);
      notices.problem('That edit could not be duplicated. This device may be full.');
    }
  }

  async function remove(name) {
    const sure = await askBeforeLosing({
      title: `Delete "${name}"?`, keep: 'Keep it', lose: 'Delete edit',
      detail: 'The edit is permanently deleted from this device. Videos you saved are not deleted.',
    });
    if (!sure) return false;
    await whileHeld(async () => {
      node.inert = true;
      await projectDatabase.deleteProject(project).catch((error) => { node.inert = false; throw error; });
      await leaveSoftly(node);
    });
    await sweepMedia();
    return true;
  }

  async function openMenu() {
    const { name, choice } = await openProjectMenu(project);
    const renamed = name !== project.name;
    if (renamed) await rename(name);
    if (choice === 'duplicate') await duplicate();
    if (choice === 'backup') await openBackup({ ids: [project.id], name, notices, onBackedUp });
    const removed = choice === 'delete' && await remove(name);
    if (renamed || removed || choice === 'duplicate') await onChange();
  }

  const cover = el('button', { type: 'button', className: 'cover', onClick: () => onReopen(project) },
    project.cover ? el('img', { src: project.cover, alt: '', draggable: 'false' }) : eyepatch(),
    el('span', {}, project.name));
  attachLongPress(cover, openMenu);
  const node = el('article', { className: 'project-card' }, cover, iconButton('more', `More for ${project.name}`, openMenu, { 'data-sound': 'open' }));
  return node;
}
