import { findOverlay } from '../config/overlays.js';
import { releaseFollowers } from '../core/linkEdits.js';
import { liftClip, lowerLayer } from '../core/laneMoves.js';
import { useTappedBeat } from '../core/beatEdits.js';
import * as edits from '../core/projectEdits.js';
import { createClip, createLayer, createOverlay, createSong, createText } from '../core/projectModel.js';
import { findItem, mainEnd, startOf } from '../core/timelineMath.js';
import { aspectRatio } from '../core/videoShape.js';
import { createClipActions } from './clipActions.js';
import { createFileBringer } from './fileBringer.js';
import { ACCEPT, pickFiles } from './filePicker.js';
import { copyFrom, pasteOnto, tapStar } from './keyframeMenu.js';

export function createEditorActions(app) {
  const { store, player, session, notices } = app;
  const bringIn = createFileBringer(app);
  const selected = () => session.state.selectedId;

  function insertIndex() {
    const { project } = store;
    let end = 0;
    const index = project.clips.findIndex((clip) => { end += clip.duration; return player.time < end - 0.05; });
    return index < 0 ? project.clips.length : index + 1;
  }

  function openOnClip(panel, what) {
    const { clips } = store.project;
    const here = clips.find((clip) => player.time < startOf(store.project, clip.id) + clip.duration - 0.01) ?? clips.at(-1);
    if (!here) { notices.problem(`Add a clip first. Then you can put ${what} on it.`); return; }
    session.select(here.id);
    session.openPanel(panel);
  }

  return {
    ...createClipActions(app, { insertIndex, bringIn }),
    async addClips() {
      const files = await pickFiles(ACCEPT.visuals);
      let index = insertIndex();
      const first = !store.project.clips.length;
      let firstId = null;
      const allAdded = await bringIn(files, (details) => {
        const clip = createClip(details, aspectRatio(store.project.aspect));
        store.apply((p) => edits.insertClip(edits.addMedia(p, details), clip, index));
        index += 1;
        firstId ??= clip.id;
        player.seek(startOf(store.project, firstId));
      });
      if (first && firstId && allAdded) notices.say('Tap a clip to edit it.');
    },
    async addLayers() {
      const files = await pickFiles(ACCEPT.visuals);
      const start = player.time;
      await bringIn(files, (details) => {
        const layer = edits.placeWithin(createLayer(details, start), mainEnd(store.project));
        store.apply((p) => edits.addFloating(edits.addMedia(p, details), 'layers', layer));
        session.select(layer.id);
        player.seek(layer.start);
      });
    },
    addOverlay(id) {
      const layer = edits.placeWithin(createOverlay(findOverlay(id), player.time), mainEnd(store.project));
      store.apply((p) => edits.addFloating(p, 'layers', layer));
      session.selectInPanel(layer.id, 'overlay');
      player.seek(layer.start);
    },
    async addSong() {
      const files = await pickFiles(ACCEPT.sounds, false);
      const start = store.project.songs.length ? player.time : 0;
      await bringIn(files, (details) => {
        const song = createSong(details, start);
        const hasBeats = details.beats.length > 0;
        const replaces = hasBeats && store.project.tappedBeat;
        store.apply((p) => edits.addFloating(edits.addMedia(replaces ? useTappedBeat(p, null) : p, details), 'songs', song));
        session.select(song.id);
        const ends = mainEnd(store.project);
        notices.say(ends && song.start >= ends - 0.1 ? 'Song added at the red line, after your last clip. Drag it back to hear it with your video.' : replaces ? 'Song added. Its beats replace the ones you tapped.' : hasBeats ? 'Song added. The gold dots are its beats.' : 'Song added.');
      }, { asSound: true });
    },
    addText() {
      const layer = edits.placeWithin(createText('Your text', player.time), mainEnd(store.project));
      store.apply((p) => edits.addFloating(p, 'layers', layer));
      session.select(layer.id);
      player.seek(layer.start);
      session.openPanel('text', { typing: true });
    },
    openTransition() {
      const { clips } = store.project;
      if (clips.length < 2) { notices.problem('Add a second clip first. A transition goes between two clips.'); return; }
      const index = Math.min(clips.findIndex((clip) => clip.id === selected()), clips.length - 2);
      const { id, duration } = clips[index];
      session.openCut(id);
      player.seek(startOf(store.project, id) + duration);
    },
    openEffects: () => openOnClip('effects', 'effects'),
    openFilters: () => openOnClip('filters', 'a filter'),
    lift() {
      const id = selected();
      store.apply((p) => liftClip(p, id));
      session.select(id);
      player.seek(startOf(store.project, id));
      notices.say('It is now an overlay on top of your clips. Drag its bar to move it in time.');
    },
    lower() {
      const id = selected();
      store.apply((p) => lowerLayer(releaseFollowers(p, id, player.time), id, insertIndex(), player.time));
      session.select(id);
      player.seek(startOf(store.project, id));
    },
    split() {
      const id = selected();
      const { project, rightId } = edits.splitItem(store.project, id, player.time);
      if (!rightId) { notices.problem('Move the red line to where you want the cut, then tap Split.'); return; }
      store.apply(() => project);
      session.select(rightId);
    },
    duplicate() {
      const { project, copyId } = edits.duplicateItem(store.project, selected());
      store.apply(() => project);
      session.select(copyId);
    },
    remove() {
      const id = selected();
      session.select(null);
      store.apply((p) => edits.removeItem(releaseFollowers(p, id, player.time), id));
    },
    moveBack() { move(-1); },
    moveOn() { move(1); },
    behind() { stack(-1, 'There is nothing behind this.'); },
    inFront() { stack(1, 'This is already in front.'); },
    toggleKeyframe() {
      const id = selected();
      const from = startOf(store.project, id);
      const { duration } = findItem(store.project, id).item;
      if (player.time < from - 0.02 || player.time > from + duration + 0.02) { notices.problem('Move the red line onto this clip first.'); return; }
      if (player.playing) player.pause();
      const t = Math.min(Math.max(player.time - from, 0), duration);
      tapStar(app, id, t);
    },
    copyKeyframes() { copyFrom(app, selected()); },
    pasteKeyframes() { pasteOnto(app, selected()); },
  };

  function stack(step, nothing) {
    const next = edits.restack(store.project, selected(), step);
    if (next === store.project) notices.say(nothing); else store.apply(() => next);
  }

  function move(step) {
    const id = selected();
    store.apply((p) => edits.moveInLane(p, id, step));
    if (findItem(store.project, id)?.lane === 'clips') player.seek(startOf(store.project, id) + 0.01);
  }
}
