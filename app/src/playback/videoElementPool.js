import { APP } from '../config/appConfig.js';
import { createVideoWaker } from '../media/videoWaking.js';
import { layoutClips, playbackRateAt, sourceTimeAt, transitionLength } from '../core/timelineMath.js';

const WARM_UP_SECONDS = 1.2;
const DRIFT_SECONDS = 0.35;
const STILL_SECONDS = 0.02;
const END_GAP_SECONDS = 0.05;
const SEEK_GAP_MS = 700;
const LONGEST_LEAD_SECONDS = 0.6;
const PACE = { ignore: 0.04, perSecond: 2, most: 0.4, step: 0.1 };
const RATE = { min: 0.0625, max: 8 };

function videoWindows(project) {
  const clips = layoutClips(project).map(({ clip, index, start, end }) => ({
    item: clip, start,
    showFrom: start - transitionLength(project, index - 1) / 2,
    showTo: end + transitionLength(project, index) / 2,
  }));
  const layers = project.layers.map((item) => ({ item, start: item.start, showFrom: item.start, showTo: item.start + item.duration }));
  return [...clips, ...layers].filter(({ item }) => item.kind === 'video');
}

function nearest(project, t) {
  const wait = (w) => (t < w.showFrom ? w.showFrom - t : 0);
  return videoWindows(project)
    .filter((w) => t > w.showFrom - WARM_UP_SECONDS && t < w.showTo + 0.1)
    .sort((a, b) => wait(a) - wait(b))
    .slice(0, APP.maxVideoPlayers);
}

function withRestart(project, near, restartT) {
  const known = new Set(near.map(({ item }) => item.id));
  const first = nearest(project, restartT).filter(({ item }) => !known.has(item.id)).map((w) => ({ ...w, restart: true }));
  return [...near, ...first].slice(0, APP.maxVideoPlayers);
}

function paceFor(behind) {
  if (Math.abs(behind) < PACE.ignore) return 1;
  const change = Math.min(Math.max(behind * PACE.perSecond, -PACE.most), PACE.most);
  return 1 + Math.round(change / PACE.step) * PACE.step;
}

export function createVideoElementPool(media, onFrame, onBlocked) {
  const shelf = document.createElement('div');
  shelf.className = 'video-shelf';
  document.body.append(shelf);
  const players = new Map();
  const idle = [];
  let waiting = false;

  function createPlayer() {
    const video = document.createElement('video');
    Object.assign(video, { muted: true, playsInline: true, preload: 'auto' });
    const player = { video, waker: createVideoWaker(video, onFrame), wanted: null, mediaId: null, soughtAt: -Infinity, lead: 0, timing: false };
    video.addEventListener('loadeddata', onFrame);
    video.addEventListener('seeked', () => {
      if (player.timing) player.lead = Math.min((performance.now() - player.soughtAt) / 1000, LONGEST_LEAD_SECONDS);
      player.timing = false;
      if (player.wanted !== null && video.paused && Math.abs(video.currentTime - player.wanted) > STILL_SECONDS) {
        video.currentTime = player.wanted;
      } else {
        onFrame();
      }
    });
    shelf.append(video);
    return player;
  }

  function acquire(item) {
    const known = players.get(item.id);
    if (known?.mediaId === item.mediaId) return known;
    if (known) release(item.id);
    const url = media.urlOf(item.mediaId);
    if (!url) return null;
    const player = idle.pop() ?? createPlayer();
    player.wanted = null;
    player.mediaId = item.mediaId;
    Object.assign(player, { soughtAt: -Infinity, lead: 0, timing: false });
    player.video.src = url;
    player.video.load();
    players.set(item.id, player);
    return player;
  }

  function release(id) {
    const player = players.get(id);
    player.wanted = null;
    player.waker.cancel();
    player.video.pause();
    player.video.removeAttribute('src');
    player.video.load();
    players.delete(id);
    idle.push(player);
  }

  const releaseAll = () => [...players.keys()].forEach(release);

  function hold(player, target) {
    const { video } = player;
    player.wanted = target;
    player.timing = false;
    if (player.waker.waking) return;
    if (!video.paused) video.pause();
    if (!video.seeking && Math.abs(video.currentTime - target) > STILL_SECONDS) video.currentTime = target;
  }

  function run(player, target, rate, end) {
    const { video } = player;
    player.wanted = null;
    const behind = target - video.currentTime;
    const now = performance.now();
    const seekNow = !video.seeking && Math.abs(behind) > DRIFT_SECONDS * Math.max(1, rate) && now - player.soughtAt > SEEK_GAP_MS;
    if (seekNow) {
      player.soughtAt = now;
      player.timing = true;
      video.currentTime = Math.min(target + player.lead * rate, end);
    }
    const pace = seekNow || video.seeking ? 1 : paceFor(behind / Math.max(1, rate));
    const wantedRate = Math.min(Math.max(rate * pace, RATE.min), RATE.max);
    if (Math.abs(video.playbackRate - wantedRate) > 0.005) video.playbackRate = wantedRate;
    if (video.paused && !video.ended) video.play().catch((error) => { if (error.name === 'NotAllowedError') onBlocked(); });
  }

  function frameOf(item) {
    const { video, mediaId } = players.get(item.id) ?? {};
    if (!video || mediaId !== item.mediaId || video.readyState < 2 || video.seeking) return null;
    return { source: video, width: video.videoWidth, height: video.videoHeight };
  }

  return {
    get waiting() { return waiting; },
    unlock() {
      while (players.size + idle.length < APP.maxVideoPlayers) idle.push(createPlayer());
      idle.forEach(({ video }) => video.load());
      players.forEach(({ video }) => video.play().catch(() => {}));
    },
    sync(project, t, playing, restartT = null) {
      const near = restartT === null ? nearest(project, t) : withRestart(project, nearest(project, t), restartT);
      waiting = false;
      const keep = new Set(near.map(({ item }) => item.id));
      [...players.keys()].filter((id) => !keep.has(id)).forEach(release);
      for (const { item, start, showFrom, showTo, restart } of near) {
        const player = acquire(item);
        if (!player) continue;
        const { duration } = project.media[item.mediaId];
        const showing = t >= showFrom && t < showTo;
        const localT = Math.max(restart ? restartT : t, showFrom) - start;
        const target = sourceTimeAt(item, localT, duration);
        const moving = localT >= 0 && localT < item.duration && target < duration - END_GAP_SECONDS;
        if (playing && showing && moving && !frameOf(item)) waiting = true;
        if (playing && showing && moving) run(player, target, playbackRateAt(item, localT), duration - END_GAP_SECONDS); else hold(player, target);
      }
      return near.map(({ item }) => item.mediaId);
    },
    frameOf,
    rest: releaseAll,
    destroy() {
      releaseAll();
      idle.forEach(({ waker }) => waker.destroy());
      idle.length = 0;
      shelf.remove();
    },
  };
}
