import { clockText } from '../core/clockText.js';
import { hasKeyAt } from '../core/keyframes.js';
import { isOwnFont } from '../core/projectMedia.js';
import { findItem, projectDuration, startOf } from '../core/timelineMath.js';
import { createMediaLibrary } from '../media/mediaLibrary.js';
import { createPlayer } from '../playback/player.js';
import { openOwnFont } from '../render/fontLoading.js';
import { readyTransitions } from '../render/transitionCollection.js';
import { createEditorSession } from '../state/editorSession.js';
import { createKeyClipboard } from '../state/keyClipboard.js';
import { createProjectStore } from '../state/projectStore.js';
import { createAutosave } from '../storage/autosave.js';
import { projectDatabase } from '../storage/projectDatabase.js';
import { askBeforeLosing } from './choiceDialog.js';
import { iconButton } from './controls.js';
import { createEditorActions } from './editorActions.js';
import { cleanUp, el } from './elementBuilder.js';
import { icon } from './icons.js';
import { hoop, tassel } from './ornaments.js';
import { createPanelHost } from './panels/panelHost.js';
import { createPreviewStage } from './previewStage.js';
import { openSaveDialog } from './saveDialog.js';
import { createSaveStatus } from './saveStatus.js';
import { createTimelineView } from './timelineView.js';
import { createWatchMode } from './watchMode.js';

const COVER_HEIGHT = 320;
const ZOOM_STEP = 1.5;
const RETURN_CHECK_MS = 1500;

const PROBLEMS = {
  sound: 'The sound did not start. Tap play again.',
  drawing: 'This part could not be drawn. Undo your last change, or close Tassel and open it again.',
  font: 'A font could not be loaded, so some text shows in another font. Check your connection, then open Tassel again.',
  video: 'Low Power Mode can make the preview jumpy. Your finished video will still be smooth.',
};

const isUntouched = ({ project, canUndo, canRedo }) => /^Edit \d+$/.test(project.name) && !canUndo && !canRedo && !project.lyrics.draft
  && !project.clips.length && !project.layers.length && !project.songs.length && !project.cover;

export async function createEditorScreen(options) {
  const media = createMediaLibrary();
  try {
    return await buildEditor(media, options);
  } catch (error) {
    media.destroy();
    throw error;
  }
}

async function buildEditor(media, { project, notices, preferences, sounds, onLeave }) {
  const missing = await media.open(project);
  await Promise.all(Object.keys(project.media).filter((id) => isOwnFont(id) && media.blobOf(id)).map((id) => openOwnFont(id, media.blobOf(id)).catch(() => {})));
  await readyTransitions(project).catch((error) => console.warn('Some transitions are not ready', error));
  const store = createProjectStore(project);
  const hasPicture = () => store.project.clips.length + store.project.layers.length > 0;
  const autosave = createAutosave(store, () => (hasPicture() && !player.playing ? player.snapshot(COVER_HEIGHT) : null));
  const session = createEditorSession({ zoom: preferences.values.timelineZoom });
  const canvas = el('canvas', { 'aria-label': 'Video preview' });
  let player = null;
  const stage = createPreviewStage(canvas, { store, sounds, session, getPlayer: () => player });
  const told = new Set();
  player = createPlayer({ canvas, store, media, onProblem(kind) {
    if (kind !== 'sound' && told.has(kind)) return;
    told.add(kind);
    notices.say(PROBLEMS[kind]);
  } });
  const keyClipboard = createKeyClipboard();
  const app = { store, player, session, media, notices, preferences, sounds, keyClipboard };
  const saveStatus = createSaveStatus(autosave, notices);
  const actions = createEditorActions(app);
  const timeline = createTimelineView(app, { onAdd: actions.addClips });
  const panels = createPanelHost(app, actions);
  media.mendStrips(project);

  const name = el('input', { className: 'project-name', value: project.name, 'aria-label': 'Edit name', maxlength: 60, enterkeyhint: 'done' });
  name.addEventListener('input', () => store.apply((p) => ({ ...p, name: name.value.trim() || 'My edit' }), 'name'));
  name.addEventListener('blur', () => { store.endStep(); refresh(); });
  name.addEventListener('keydown', (event) => { if (event.key === 'Enter') name.blur(); });
  const undo = iconButton('undo', 'Undo', store.undo);
  const redo = iconButton('redo', 'Redo', store.redo);
  const play = iconButton('play', 'Play', () => {
    if (projectDuration(store.project)) player.toggle(); else notices.say('Nothing to play yet. Add a clip, some text or a song first.');
  });
  play.classList.add('play');
  const time = el('span', { className: 'clock' });
  const empty = el('button', { type: 'button', className: 'empty-stage', onClick: actions.addClips }, hoop(icon('plus')), tassel('stage-tail'), el('span', {}, 'Add clips or pictures'));
  stage.node.append(empty);

  const star = iconButton('key', 'Add or remove keyframe', actions.toggleKeyframe);
  star.classList.add('star-button');

  const node = el('main', { className: 'editor' });
  const watch = createWatchMode(node, app);
  node.append(
    el('header', { className: 'top-bar' }, iconButton('back', 'All edits', leave), name, undo, redo,
      el('button', { type: 'button', className: 'save-button', onClick: () => { if (!leaving) { session.closePanel(); openSaveDialog(app); } } }, 'Export')),
    stage.node,
    el('div', { className: 'transport' }, watch.seek,
      el('div', { className: 'transport-side' }, el('div', { className: 'clock-stack' }, time, saveStatus.node), star), play, el('div', { className: 'zoom' },
        iconButton('zoomOut', 'Zoom timeline out', () => session.setZoom(session.state.zoom / ZOOM_STEP)),
        iconButton('zoomIn', 'Zoom timeline in', () => session.setZoom(session.state.zoom * ZOOM_STEP)), watch.button, watch.close)),
    timeline.node, panels.node);

  let wasPlaying = null;
  function refresh() {
    time.textContent = `${clockText(player.time, { tenths: true })} / ${clockText(projectDuration(store.project), { tenths: true })}`;
    undo.disabled = !store.canUndo;
    redo.disabled = !store.canRedo;
    empty.hidden = hasPicture();
    if (document.activeElement !== name && name.value !== store.project.name) name.value = store.project.name;
    if (wasPlaying !== player.playing) {
      wasPlaying = player.playing;
      play.replaceChildren(icon(wasPlaying ? 'pause' : 'play'));
      play.setAttribute('aria-label', wasPlaying ? 'Pause' : 'Play');
    }
    refreshStar();
    watch.refresh();
    stage.refresh();
  }

  function refreshStar() {
    const found = findItem(store.project, session.state.selectedId);
    star.hidden = !found?.item.pose;
    if (!star.hidden) star.setAttribute('aria-pressed', String(hasKeyAt(found.item, player.time - startOf(store.project, found.item.id))));
  }

  function onKey(event) {
    if (event.target.closest('input, textarea, dialog')) return;
    const command = event.ctrlKey || event.metaKey;
    if (event.key === ' ') { event.preventDefault(); player.toggle(); }
    if (command && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) store.redo(); else store.undo(); }
    if ((event.key === 'Delete' || event.key === 'Backspace') && session.state.selectedId) actions.remove();
  }
  function onVisibility() {
    if (document.hidden) { player.pause(); return; }
    setTimeout(() => {
      if (player.pictureLost) notices.problem('The preview stopped working. Tap back, then open this edit again.');
    }, RETURN_CHECK_MS);
  }
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);

  const jobs = [
    player.subscribe(refresh), store.subscribe(refresh), session.subscribe(refreshStar), watch.destroy, keyClipboard.destroy,
    () => document.removeEventListener('keydown', onKey),
    () => document.removeEventListener('visibilitychange', onVisibility),
    () => preferences.set('timelineZoom', session.state.zoom),
    saveStatus.destroy, autosave.stop, timeline.destroy, panels.destroy, stage.destroy, player.destroy, store.destroy, session.destroy, media.destroy,
  ];

  let leaving = false;
  async function leave() {
    if (leaving) return;
    leaving = true;
    node.inert = true;
    try { await saveAndLeave(); } finally { leaving = false; node.inert = false; }
  }
  async function saveAndLeave() {
    player.pause();
    session.closePanel();
    if (!(await autosave.saveFully()) && !(await askBeforeLosing({
      title: 'This edit is not saved', keep: 'Stay here', lose: 'Leave and lose changes',
      detail: 'This device may be full. Free some space, then tap "Not saved" to try again.',
    }))) return;
    if (isUntouched(store)) await projectDatabase.deleteProject(store.project).catch(() => {});
    await onLeave();
  }

  function goBack() {
    const { watching, asking, panel, selectedId } = session.state;
    if (watching) session.watch(false);
    else if (asking) session.askForPoint(null);
    else if (panel) session.closePanel();
    else if (selectedId) session.select(null);
    else leave();
  }

  refresh();
  if (missing.length) notices.say(`Some files are missing: ${missing.join(', ')}`);
  return { node, app, goBack, destroy: () => cleanUp(jobs) };
}
