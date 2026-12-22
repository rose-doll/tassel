import { APP, ASPECTS } from '../config/appConfig.js';
import { createProject } from '../core/projectModel.js';
import { projectDatabase } from '../storage/projectDatabase.js';
import { el } from './elementBuilder.js';
import { eyepatch, tassel } from './ornaments.js';
import { icon } from './icons.js';
import { openCredits } from './creditsDialog.js';
import { openBackup, openRestore } from './backupDialog.js';
import { createProjectCard } from './projectCard.js';
import { staysAwake } from './screenAwake.js';
import { aspectIcon, tapSoundButton } from './controls.js';

const FRAME_SIZE = 76;

export async function createHomeScreen({ onOpen, onReopen, notices, preferences }) {
  const list = el('div', { className: 'project-list' });
  let projects = [];

  const nextName = () => `Edit ${1 + Math.max(0, ...projects.map(({ name }) => Number(/^Edit (\d+)$/.exec(name)?.[1] ?? 0)))}`;

  const card = (project) => createProjectCard(project, {
    onReopen, notices, onChange: refresh, takenNames: () => projects.map(({ name }) => name),
  });

  const everything = el('button', { type: 'button', className: 'soft-button', 'data-sound': 'open', onClick: () => openBackup({ ids: projects.map(({ id }) => id), name: 'All my edits', notices }) }, 'Back up all');
  const bringBack = el('button', { type: 'button', className: 'soft-button', 'data-sound': 'open', onClick: async () => { if (await openRestore(notices)) await refresh(); } }, 'Open a backup');

  async function refresh() {
    projects = await projectDatabase.listProjects().catch(() => {
      notices.say('Saved edits could not be opened. Private browsing may be on.');
      return [];
    });
    everything.hidden = !projects.length;
    list.replaceChildren(...(projects.length ? projects.map(card)
      : [el('div', { className: 'empty-shelf' }, eyepatch(), el('b', {}, 'Nothing here yet'),
        el('p', { className: 'hint' }, 'Pick a shape to start your first edit.'))]));
  }

  await refresh();
  projectDatabase.spaceIsLow().then((low) => { if (low) notices.say('This device is nearly full. Deleting old edits makes room for new ones.'); });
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
    el('div', { className: 'shelf-top' }, el('h2', {}, 'Your edits'), eyepatch()), list,
    el('footer', { className: 'safe-keeping' }, el('p', { className: 'hint' }, 'Your edits live only on this device. Deleting Tassel deletes them too, so keep a backup of the ones you love.'),
      el('p', { className: 'hint' }, staysAwake()
        ? 'Your screen stays on while Tassel is showing. Lock your phone yourself when you put it down, to save battery.'
        : 'Your phone may dim its screen while you work. iOS 18.4 or newer lets Tassel keep it on.'),
      el('div', { className: 'button-pair' }, everything, bringBack),
      el('button', { type: 'button', className: 'credits-link', 'data-sound': 'open', onClick: () => openCredits() }, 'Credits and licences')));
  return { node, destroy() {} };
}
