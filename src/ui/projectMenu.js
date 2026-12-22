import { el } from './elementBuilder.js';
import { openMenu } from './menuDialog.js';

const ACTIONS = [
  { id: 'duplicate', icon: 'copy', label: 'Duplicate' },
  { id: 'backup', icon: 'backup', label: 'Back up to a file', sound: 'open' },
  { id: 'delete', icon: 'trash', label: 'Delete', sound: 'open' },
];

export async function openProjectMenu(project) {
  const name = el('input', { className: 'project-name', value: project.name, 'aria-label': 'Edit name', maxlength: 60, enterkeyhint: 'done' });
  const heading = el('label', { className: 'rename' }, el('small', {}, 'Name'), name);
  const choice = await openMenu({ label: project.name, heading, actions: ACTIONS });
  return { name: name.value.trim() || project.name, choice };
}
