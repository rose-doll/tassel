import { APP } from '../config/appConfig.js';
import { soundWindows } from '../core/soundPlan.js';
import { projectDuration } from '../core/timelineMath.js';
import { sizeFromLongSide } from '../core/videoShape.js';
import { fontTrouble } from '../render/fontLoading.js';
import { createFilmStills } from '../render/filmStills.js';
import { createPictureSources } from '../render/pictureSources.js';
import { createSceneRenderer } from '../render/sceneRenderer.js';
import { createTextRaster } from '../render/textRaster.js';
import { createSignal } from '../state/changeSignal.js';
import { relaxAudio, unlockAudio } from './audioContext.js';
import { scheduleSounds } from './audioMixer.js';
import { createVideoElementPool } from './videoElementPool.js';

const START_DELAY = 0.06;
const WARM_DELAY_MS = 400;
const PREPARE_GAP_MS = 120;
const WAITING_GAP_MS = 50;
const FRAME = APP.previewFrameSeconds;

const DARK = 24;
const isBlack = (pixels) => !pixels.some((value, i) => i % 4 !== 3 && value > DARK);

export function createPlayer({ canvas, store, media, onProblem }) {
  const signal = createSignal();
  const text = createTextRaster(() => requestDraw());
  const renderer = createSceneRenderer(canvas, { onRestored: () => requestDraw() });
  const pool = createVideoElementPool(media, () => requestDraw(), () => onProblem('video'));
  const stills = createFilmStills(media, () => requestDraw());
  const getSource = createPictureSources({ media, text, videoFrame: (item, localT) => pool.frameOf(item) ?? stills.of(item, localT, store.project.media[item.mediaId]) });
  let time = 0;
  let run = null;
  let starting = null;
  let drawHandle = 0;
  let warmHandle = 0;
  let prepareHandle = 0;
  let waitHandle = 0;
  let destroyed = false;
  let resting = false;
  let peekT = null;
  let carried = null;

  const currentTime = () => (run ? Math.min(run.fromT + Math.max(0, run.context.currentTime - run.when), run.untilT) : time);

  const atEnd = (t, project) => t >= projectDuration(project) - FRAME * 1.5;

  const shownTime = () => Math.max(0, Math.min(peekT ?? time, projectDuration(store.project) - FRAME));

  function shownProject() {
    const { project } = store;
    if (!carried) return project;
    const held = (item) => (item.id !== carried.id ? item : {
      ...item, pose: { ...item.pose, ...carried.pose }, keys: Object.fromEntries(Object.entries(item.keys).filter(([prop]) => !carried.pose[prop])),
    });
    return { ...project, clips: project.clips.map(held), layers: project.layers.map(held) };
  }

  function draw() {
    drawHandle = 0;
    if (destroyed || resting) return;
    const { project } = store;
    if (run) {
      time = currentTime();
      if (time >= run.untilT || run.context.state !== 'running') stop();
    }
    const { width, height } = sizeFromLongSide(project.aspect, APP.previewLongSide);
    try {
      renderer.resize(width, height);
      pool.sync(project, shownTime(), Boolean(run), !run && atEnd(shownTime(), project) ? 0 : null).forEach(stills.prepare);
      renderer.render(shownProject(), shownTime(), getSource, { playing: Boolean(run) });
    } catch (error) {
      console.error(error);
      if (run || starting) stop();
      onProblem('drawing');
    }
    signal.notify();
    clearTimeout(waitHandle);
    if (run && pool.waiting) waitHandle = setTimeout(requestDraw, WAITING_GAP_MS); else if (run) requestDraw();
  }

  function drawForPicture() {
    try { return renderer.render(store.project, shownTime(), getSource); } catch (error) { console.warn('No picture could be taken', error); return null; }
  }

  function requestDraw() {
    if (!drawHandle && !destroyed && !resting) drawHandle = requestAnimationFrame(draw);
  }

  function stop() {
    time = currentTime();
    starting = null;
    run?.silence();
    run = null;
    relaxAudio();
    requestDraw();
  }

  async function play({ until = Infinity } = {}) {
    const { project } = store;
    const endT = projectDuration(project);
    if (run || starting || !endT) return;
    const turn = {};
    starting = turn;
    pool.unlock();
    try {
      const context = await unlockAudio();
      const sounds = await media.loadSounds(soundWindows(project));
      if (destroyed || starting !== turn) return;
      const fromT = atEnd(time, project) ? 0 : time;
      const untilT = Math.min(endT, Math.max(until, fromT + FRAME));
      const when = context.currentTime + START_DELAY;
      const silence = scheduleSounds({ context, project, sounds, fromT, untilT, when });
      run = { context, fromT, untilT, when, silence };
    } catch (error) {
      console.error(error);
      if (starting === turn) onProblem('sound');
    } finally {
      if (starting === turn) starting = null;
      if (!run) relaxAudio();
      requestDraw();
    }
  }

  function warmSounds() {
    clearTimeout(warmHandle);
    warmHandle = setTimeout(() => media.loadSounds(soundWindows(store.project)), WARM_DELAY_MS);
  }

  function prepareDrawing() {
    clearTimeout(prepareHandle);
    prepareHandle = setTimeout(() => { if (!run && !starting && !resting && renderer.prepareNext(store.project)) prepareDrawing(); }, PREPARE_GAP_MS);
  }

  const unsubscribe = [
    store.subscribe((project) => {
      if (run || starting) stop();
      warmSounds();
      prepareDrawing();
      time = Math.min(time, projectDuration(project));
      renderer.forget(new Set([...project.clips, ...project.layers].map((item) => item.id)));
      requestDraw();
    }),
    media.subscribe(() => requestDraw()),
    fontTrouble.subscribe(() => onProblem('font')),
  ];
  warmSounds();
  prepareDrawing();
  requestDraw();

  return {
    get time() { return currentTime(); },
    get playing() { return Boolean(run || starting); },
    get pictureLost() { return renderer.lost; },
    subscribe: signal.subscribe,
    play,
    pause: () => (run || starting) && stop(),
    toggle() { if (run || starting) stop(); else play(); },
    seek(t) {
      if (run || starting) stop();
      time = Math.min(Math.max(0, t), projectDuration(store.project));
      requestDraw();
    },
    carry(held) { carried = held; requestDraw(); },
    wake() { pool.unlock(); unlockAudio().catch(() => onProblem('sound')); },
    get peeking() { return peekT !== null; },
    peek(t) {
      peekT = t;
      requestDraw();
    },
    rest(on) {
      resting = on;
      if (on) { stop(); pool.rest(); renderer.forget(new Set()); text.clear(); } else requestDraw();
    },
    snapshot(height) {
      const seen = drawForPicture();
      if (!seen || renderer.lost || !seen.length || !seen.every(({ item }) => renderer.boxOf(item))) return null;
      const still = document.createElement('canvas');
      still.height = height;
      still.width = Math.round((canvas.width / canvas.height) * height);
      const context = still.getContext('2d');
      context.drawImage(canvas, 0, 0, still.width, still.height);
      if (isBlack(context.getImageData(0, 0, still.width, still.height).data)) return null;
      return still.toDataURL('image/jpeg', 0.8);
    },
    boxOf: (item) => renderer.boxOf(item),
    get frame() { return renderer.size; },
    destroy() {
      stop();
      destroyed = true;
      clearTimeout(warmHandle);
      clearTimeout(prepareHandle);
      clearTimeout(waitHandle);
      cancelAnimationFrame(drawHandle);
      unsubscribe.forEach((off) => off());
      pool.destroy();
      stills.destroy();
      text.clear();
      renderer.destroy();
      signal.clear();
    },
  };
}
