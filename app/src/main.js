import { createEditorScreen } from './ui/editorScreen.js';
import { createHomeScreen } from './ui/homeScreen.js';
import { createNotices } from './ui/notices.js';
import { createUiSoundPlayer } from './playback/uiSoundPlayer.js';
import { withoutUnusedMedia } from './core/projectMedia.js';
import { upgradeProject } from './core/projectUpgrade.js';
import { createAppVersion } from './storage/appVersion.js';
import { holdEdit } from './storage/editLock.js';
import { sweepMedia } from './storage/mediaSweep.js';
import { projectDatabase } from './storage/projectDatabase.js';
import { createAppUpdate } from './ui/appUpdate.js';
import { attachBackButton } from './ui/backButton.js';
import { isApple, isInstalled } from './ui/deviceKind.js';
import { attachEscapeKey, hasDialog, onDialogChange, stepBackFromDialog } from './ui/dialogStack.js';
import { createInstallOffer } from './ui/installOffer.js';
import { attachKeyboardRoom } from './ui/keyboardRoom.js';
import { createPreferences } from './state/preferences.js';
import { attachScreenAwake } from './ui/screenAwake.js';
import { attachTapFeedback } from './ui/tapFeedback.js';
import { attachTapGuard } from './ui/tapGuard.js';

const root = document.getElementById('app');
const preferences = createPreferences();
const sounds = createUiSoundPlayer(preferences);
const notices = createNotices(document.body, sounds);
const install = createInstallOffer({ notices });
attachTapGuard(document.body);
attachTapFeedback(document.body, sounds);
attachKeyboardRoom(document.documentElement);
attachScreenAwake();
let screen = null;
let letGo = () => {};
let heldId = null;
let opening = false;

const update = createAppUpdate({
  version: createAppVersion({ workers: location.hostname === 'localhost' ? undefined : navigator.serviceWorker }),
  notices,
  isFree: () => !opening && !notices.isBusy && !hasDialog() && !screen?.goBack,
  reopen() {
    backButton?.destroy();
    location.reload();
  },
});

function goBack() {
  if (!opening && !notices.isBusy && !stepBackFromDialog()) screen?.goBack?.();
}
attachEscapeKey();
const backButton = isApple() && isInstalled() ? null : attachBackButton({ canGoBack: () => opening || hasDialog() || Boolean(screen?.goBack), goBack });
if (backButton) onDialogChange(backButton.settle);

async function show(create) {
  try {
    const next = await create();
    screen?.destroy();
    screen = next;
    root.replaceChildren(next.node);
    backButton?.settle();
    return true;
  } catch (error) {
    console.error(error);
    notices.problem('That screen could not open. Close Tassel and open it again.');
    return false;
  }
}

async function withoutLeftovers(saved) {
  const { project, unusedIds } = withoutUnusedMedia(saved);
  if (!unusedIds.length) return saved;
  try {
    await projectDatabase.saveProject(project);
    await projectDatabase.deleteUnlistedMedia(unusedIds);
  } catch (error) {
    console.warn('Tidying up did not finish', error);
  }
  return project;
}

async function freeSpaceOfHeld() {
  const saved = heldId && await projectDatabase.loadProject(heldId).catch(() => null);
  if (!saved) return;
  const { project, tooNew } = upgradeProject(saved);
  if (!tooNew) await withoutLeftovers(project);
}

async function goHome() {
  const opened = await show(async () => {
    await freeSpaceOfHeld();
    return createHomeScreen({ notices, preferences, update, install, onOpen: openProject, onReopen: reopen });
  });
  if (!opened) return;
  heldId = null;
  const freed = letGo();
  letGo = () => {};
  await freed;
  await sweepMedia();
}

async function openHeld(id, prepare) {
  if (opening) return;
  opening = true;
  backButton?.settle();
  try {
    const release = await holdEdit(id);
    if (!release) { notices.problem('This edit is already open in another window. Close it there first.'); return; }
    const project = await prepare().catch((error) => {
      console.error(error);
      notices.problem('That edit could not be opened. Try again.');
      return null;
    });
    if (!project) { release(); return; }
    letGo();
    letGo = release;
    heldId = id;
    const opened = await show(() => createEditorScreen({ project, notices, preferences, sounds, onLeave: goHome }));
    if (!opened) { letGo(); letGo = () => {}; heldId = null; }
  } finally {
    opening = false;
    backButton?.settle();
  }
}

async function freshCopy(id) {
  const saved = await projectDatabase.loadProject(id);
  if (!saved) { notices.problem('That edit was deleted in another window.'); goHome(); return null; }
  const { project: upgraded, tooNew } = upgradeProject(saved);
  if (tooNew) { notices.problem('This edit was made with a newer Tassel. Go online, then tap Update on the main menu when it appears.'); return null; }
  return withoutLeftovers(upgraded);
}

const openProject = (project) => openHeld(project.id, async () => project);
const reopen = ({ id }) => openHeld(id, () => freshCopy(id));

async function start() {
  if (await update.switchAtStart()) return;
  goHome();
  update.keepLooking();
}
start();
