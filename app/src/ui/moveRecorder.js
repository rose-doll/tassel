import { valueAt } from '../core/keyframes.js';
import { leaderPose, momentOf, surroundings } from '../core/itemMotion.js';
import { followedPose, ownPose } from '../core/layerLinks.js';
import { playedOut } from '../core/playedOut.js';
import { updateItem } from '../core/projectEdits.js';
import { applyRecording, carriedPose } from '../core/recordedMove.js';
import { findItem, startOf } from '../core/timelineMath.js';

const LEAST_SECONDS = 0.4;
const EDGE = 0.01;
const MOVED = ['position', 'scale', 'rotation'];

export function createMoveRecorder({ store, player, session }, id, { onChange, onProblem }) {
  const fingers = new Map();
  const item = () => findItem(store.project, id)?.item;
  let take = null;

  const points = () => [...fingers.values()];
  function regrip() { take.from = points(); take.base = take.wanted = onScreen(take.pose); }

  const leaderNow = () => leaderPose(take.item, player.time - take.start, { ...take.around, startsAt: take.start });
  function onScreen(pose) {
    const lead = leaderNow();
    return lead ? followedPose(pose, lead, take.item.link.from, take.around.ratio) : pose;
  }
  const movingBy = (one, localT, taken) => Object.fromEntries(MOVED.filter((prop) => !taken.has(prop))
    .map((prop) => [prop, valueAt(one, prop, momentOf(store.project, one, prop, localT))]));
  function settle() {
    const lead = leaderNow();
    const own = lead ? ownPose(take.wanted, lead, take.item.link.from, take.around.ratio) : take.wanted;
    const moved = Object.fromEntries([...take.props].map((prop) => [prop, own[prop]]));
    take.pose = { ...movingBy(take.item, Math.min(player.time - take.start, take.duration), take.props), ...moved };
    player.carry({ id, pose: moved });
  }

  function begin() {
    const start = startOf(store.project, id);
    const { duration } = item();
    let localT = player.time - start;
    if (localT < 0 || localT > duration - LEAST_SECONDS) { localT = 0; player.seek(start); }
    const pose = movingBy(item(), localT, new Set());
    take = { item: item(), around: surroundings(store.project), start, duration, pose, from: points(), props: new Set(['position']), samples: [{ t: localT, ...pose }] };
    regrip();
    settle();
    player.play({ until: start + duration - EDGE });
    onChange('going');
  }

  function finish() {
    if (!take) return;
    settle();
    const { samples, props } = take;
    fingers.clear();
    const end = Math.max(Math.min(player.time - take.start, take.duration), samples.at(-1).t);
    samples.push({ t: end, ...take.pose });
    take = null;
    if (player.playing) player.pause();
    player.carry(null);
    if (samples.at(-1).t - samples[0].t < LEAST_SECONDS) { onChange('ready'); onProblem(); return; }
    session.takeTouches(null);
    store.apply((p) => updateItem(p, id, (it) => applyRecording(it, samples, [...props], playedOut(p, it, samples[0].t))));
    onChange('done');
  }

  function onTouch(kind, finger, point) {
    if (kind === 'down') {
      if (!item()) return;
      fingers.set(finger, point);
      if (!take) { begin(); return; }
      if (fingers.size > 1) ['scale', 'rotation'].forEach((prop) => take.props.add(prop));
      regrip();
      return;
    }
    if (!fingers.has(finger)) return;
    if (kind === 'move') fingers.set(finger, point);
    if (take) follow();
    if (kind !== 'up') return;
    fingers.delete(finger);
    if (take && fingers.size) regrip(); else finish();
  }

  function follow() {
    take.wanted = carriedPose(take.base, take.from, points(), player.frame);
    settle();
  }

  function onTick() {
    if (!take) return;
    if (!player.playing) { finish(); return; }
    const t = Math.min(player.time - take.start, take.duration);
    if (t <= take.samples.at(-1).t) return;
    settle();
    take.samples.push({ t, ...take.pose });
  }

  const unsubscribe = player.subscribe(onTick);
  return {
    ready() {
      if (player.playing) player.seek(startOf(store.project, id));
      player.wake();
      fingers.clear();
      session.takeTouches(onTouch);
      onChange('ready');
    },
    destroy() {
      unsubscribe();
      fingers.clear();
      if (take) finish();
      session.takeTouches(null);
      player.carry(null);
    },
  };
}
