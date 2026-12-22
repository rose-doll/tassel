import { APP } from '../config/appConfig.js';
import { layoutClips, playbackRateAt, sourceTimeAt, transitionLength } from '../core/timelineMath.js';

const WARM_UP_SECONDS = 1.2;
const DRIFT_SECONDS = 0.14;
const STILL_SECONDS = 0.02;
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

export function createVideoElementPool(media, onFrame, onBlocked) {
  const shelf = document.createElement('div');
  shelf.className = 'video-shelf';
  document.body.append(shelf);
  const players = new Map();
  const idle = [];

  function createPlayer() {
    const video = document.createElement('video');
    Object.assign(video, { muted: true, playsInline: true, preload: 'auto' });
    const player = { video, wanted: null, mediaId: null };
    video.addEventListener('loadeddata', onFrame);
    video.addEventListener('seeked', () => {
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
    player.video.src = url;
    player.video.load();
    players.set(item.id, player);
    return player;
  }

  function release(id) {
    const player = players.get(id);
    player.wanted = null;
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
    if (!video.paused) video.pause();
    if (!video.seeking && Math.abs(video.currentTime - target) > STILL_SECONDS) video.currentTime = target;
  }

  function run(player, target, rate) {
    const { video } = player;
    player.wanted = null;
    video.playbackRate = Math.min(Math.max(rate, RATE.min), RATE.max);
    if (!video.seeking && Math.abs(video.currentTime - target) > DRIFT_SECONDS * Math.max(1, rate)) video.currentTime = target;
    if (video.paused) video.play().catch((error) => { if (error.name === 'NotAllowedError') onBlocked(); });
  }

  return {
    unlock() {
      while (players.size + idle.length < APP.maxVideoPlayers) idle.push(createPlayer());
      idle.forEach(({ video }) => video.load());
      players.forEach(({ video }) => video.play().catch(() => {}));
    },
    sync(project, t, playing) {
      const near = nearest(project, t);
      const keep = new Set(near.map(({ item }) => item.id));
      [...players.keys()].filter((id) => !keep.has(id)).forEach(release);
      for (const { item, start, showFrom, showTo } of near) {
        const player = acquire(item);
        if (!player) continue;
        const { duration } = project.media[item.mediaId];
        const showing = t >= showFrom && t < showTo;
        const localT = (showing ? t : Math.max(t, showFrom)) - start;
        const target = sourceTimeAt(item, localT, duration);
        const moving = localT >= 0 && localT < item.duration && target < duration - 0.05;
        if (playing && showing && moving) run(player, target, playbackRateAt(item, localT)); else hold(player, target);
      }
    },
    frameOf(item) {
      const { video, mediaId } = players.get(item.id) ?? {};
      if (!video || mediaId !== item.mediaId || video.readyState < 2 || video.seeking) return null;
      return { source: video, width: video.videoWidth, height: video.videoHeight };
    },
    rest: releaseAll,
    destroy() {
      releaseAll();
      idle.length = 0;
      shelf.remove();
    },
  };
}
