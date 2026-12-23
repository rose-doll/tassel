import { APP } from '../config/appConfig.js';
import { DEFAULT_CARD } from '../config/colourCards.js';
import { createPages, flipbookLength, inDrawingOrder } from '../core/flipbook.js';
import { footageWindow, freezeAt, isBackwards, playBackwards, playForwards, replaceMedia } from '../core/footageEdits.js';
import { keepUsualFraming } from '../core/framingUpkeep.js';
import { isSeeThrough, putBehind } from '../core/laneMoves.js';
import { createCard, createClip, createLayer } from '../core/projectModel.js';
import * as edits from '../core/projectEdits.js';
import { findItem, mainEnd, projectDuration, sourceTimeAt, startOf } from '../core/timelineMath.js';
import { grabFrame } from '../media/frameGrab.js';
import { pictureFile } from '../media/pictureFile.js';
import { reverseVideo } from '../media/videoReverser.js';
import { openCropDialog } from './cropDialog.js';
import { ACCEPT, pickFiles } from './filePicker.js';
import { NO_SPACE, isOutOfSpace } from './spaceMessages.js';

const LONGEST_REVERSE = 60;

export function createClipActions(app, { insertIndex, bringIn }) {
  const { store, player, session, media, notices } = app;
  const chosen = () => findItem(store.project, session.state.selectedId);
  const localT = (item) => Math.min(Math.max(player.time - startOf(store.project, item.id), 0), item.duration - 1 / 60);

  async function working(message, job) {
    player.pause();
    notices.busy(message);
    try {
      return await job();
    } catch (error) {
      console.error(error);
      notices.problem(isOutOfSpace(error) ? NO_SPACE
        : error.name === 'ImportProblem' ? error.message : 'That did not work with this video. Please try again.');
      return null;
    } finally {
      notices.busy(null);
    }
  }

  return {
    async addDrawings() {
      const files = inDrawingOrder(await pickFiles(ACCEPT.pictures));
      const start = player.time;
      const drawings = [];
      const allAdded = await bringIn(files, (details) => drawings.push(details), { asPage: true });
      if (!drawings.length) return;
      const pages = createPages(drawings.map(({ id }) => id));
      const paged = { pages, duration: flipbookLength(pages) };
      const [first] = drawings;
      const onTop = store.project.clips.length > 0;
      const item = onTop ? edits.placeWithin({ ...createLayer(first, start), ...paged }, mainEnd(store.project))
        : { ...createClip(first), ...paged, framing: 'fit', mirrorEdges: false };
      store.apply((project) => {
        const held = drawings.reduce(edits.addMedia, project);
        return onTop ? edits.addFloating(held, 'layers', item) : edits.insertClip(held, item);
      });
      session.select(item.id);
      player.seek(startOf(store.project, item.id));
      session.openPanel('flipbook');
      if (drawings.length === 1 && allAdded) notices.say('That is one drawing. Tap "Add drawings" to add the rest.');
    },
    addCard() {
      const { clips } = store.project;
      const card = createCard(DEFAULT_CARD);
      const here = clips.find((clip) => player.time < startOf(store.project, clip.id) + clip.duration - 0.01) ?? clips.at(-1);
      if (here && isSeeThrough(store.project, here)) {
        store.apply((project) => putBehind(project, here.id, card));
        session.select(card.id);
        session.openPanel('card');
        notices.say('Background added.');
        return;
      }
      const item = clips.length ? card : { ...card, duration: Math.max(card.duration, projectDuration(store.project)) };
      store.apply((project) => edits.insertClip(project, item, insertIndex()));
      session.select(item.id);
      player.seek(startOf(store.project, item.id));
      session.openPanel('card');
    },
    async replace() {
      const { item } = chosen();
      const files = await pickFiles(ACCEPT.visuals, false);
      await bringIn(files, (details) => {
        store.apply((project) => keepUsualFraming(project, replaceMedia(project, item.id, details)));
        if (findItem(store.project, item.id).item.duration < item.duration - 0.05) notices.say('The new video is shorter, so this clip is shorter now.');
      });
    },
    async freeze() {
      const { item } = chosen();
      const from = startOf(store.project, item.id);
      if (player.time < from - 0.02 || player.time > from + item.duration + 0.02) { notices.problem('Move the red line to the moment you want to freeze.'); return; }
      const t = from + localT(item);
      const original = store.project.media[item.mediaId];
      const details = await working('Freezing that moment', async () => {
        const canvas = await grabFrame(media.blobOf(item.mediaId), sourceTimeAt(item, t - from, original.duration));
        const blob = await pictureFile(canvas, original.name, 'image/jpeg', 0.95);
        return media.add(new File([blob], `${original.name} still.jpg`, { type: 'image/jpeg' }));
      });
      if (!details) return;
      const { project, stillId } = freezeAt(store.project, item.id, t, details, APP.freezeSeconds);
      store.apply(() => project);
      session.select(stillId);
      player.seek(startOf(project, stillId));
      notices.say('Frozen for one second. Drag its end to hold it longer.');
    },
    async reverse() {
      const { item } = chosen();
      if (isBackwards(store.project, item)) {
        store.apply((project) => playForwards(project, item.id));
        notices.say('Playing forwards again.');
        return;
      }
      const window = footageWindow(item);
      if (window.to - window.from > LONGEST_REVERSE) { notices.problem(`Split off a shorter part first. Up to ${LONGEST_REVERSE} seconds can play backwards.`); return; }
      const original = store.project.media[item.mediaId];
      const details = await working('Reversing', async () => {
        const blob = await reverseVideo(media.blobOf(item.mediaId), { from: window.from, to: Math.min(window.to, original.duration) }, {
          onProgress: (share) => notices.busy(`Reversing, ${Math.round(share * 100)}%`),
        });
        return media.add(new File([blob], `${original.name}.mp4`, { type: 'video/mp4' }));
      });
      if (!details || !findItem(store.project, item.id)) return;
      store.apply((project) => playBackwards(project, item.id, { ...details, name: original.name, madeFrom: item.mediaId, window }));
      notices.say(original.hasAudio && !item.muted ? 'The clip now plays backwards, without sound.' : 'The clip now plays backwards.');
    },
    async crop() {
      const { item } = chosen();
      const opened = await working('Opening', () => openCropDialog(app, item, localT(item)).then(() => true));
      if (opened) session.closePanel();
    },
  };
}
