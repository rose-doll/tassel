import { createEditorScreen } from './ui/editorScreen.js';
import { createHomeScreen } from './ui/homeScreen.js';
import { createNotices } from './ui/notices.js';
import { createUiSoundPlayer } from './playback/uiSoundPlayer.js';
import { withoutUnusedMedia } from './core/projectMedia.js';
import { upgradeProject } from './core/projectUpgrade.js';
import { holdEdit } from './storage/editLock.js';
import { sweepMedia } from './storage/mediaSweep.js';
import { projectDatabase } from './storage/projectDatabase.js';
import { attachBackButton } from './ui/backButton.js';
import { isApple } from './ui/deviceKind.js';
import { attachEscapeKey, hasDialog, onDialogChange, stepBackFromDialog } from './ui/dialogStack.js';
import { attachKeyboardRoom } from './ui/keyboardRoom.js';
import { createPreferences } from './state/preferences.js';
import { attachScreenAwake } from './ui/screenAwake.js';
import { attachTapFeedback } from './ui/tapFeedback.js';
import { attachTapGuard } from './ui/tapGuard.js';

const root = document.getElementById('app');
const preferences = createPreferences();
const sounds = createUiSoundPlayer(preferences);
const notices = createNotices(document.body, sounds);
attachTapGuard(document.body);
attachTapFeedback(document.body, sounds);
attachKeyboardRoom(document.documentElement);
attachScreenAwake();
let screen = null;
let letGo = () => {};
let opening = false;

function goBack() {
  if (!opening && !notices.isBusy && !stepBackFromDialog()) screen?.goBack?.();
}
attachEscapeKey();
const backButton = isApple() ? null : attachBackButton({ canGoBack: () => opening || hasDialog() || Boolean(screen?.goBack), goBack });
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

async function goHome() {
  await show(() => createHomeScreen({ notices, preferences, onOpen: openProject, onReopen: reopen }));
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
    const opened = await show(() => createEditorScreen({ project, notices, preferences, sounds, onLeave: goHome }));
    if (!opened) { letGo(); letGo = () => {}; }
  } finally {
    opening = false;
    backButton?.settle();
  }
}

async function freshCopy(id) {
  const saved = await projectDatabase.loadProject(id);
  if (!saved) { notices.problem('That edit was deleted in another window.'); goHome(); return null; }
  const { project: upgraded, tooNew } = upgradeProject(saved);
  if (tooNew) { notices.problem('This edit was made with a newer Tassel. Go online, then close and reopen the app.'); return null; }
  const { project, unusedIds } = withoutUnusedMedia(upgraded);
  if (!unusedIds.length) return upgraded;
  try {
    await projectDatabase.saveProject(project);
    await projectDatabase.deleteUnlistedMedia(unusedIds);
  } catch (error) {
    console.warn('Tidying up did not finish', error);
  }
  return project;
}

const openProject = (project) => openHeld(project.id, async () => project);
const reopen = ({ id }) => openHeld(id, () => freshCopy(id));

goHome();
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('./serviceWorker.js').catch((error) => console.warn('Offline use is not available', error));
}
