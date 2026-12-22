import { APP } from '../config/appConfig.js';
import { DANCE_MOVES, REPEATS } from '../config/danceMoves.js';
import { followedPose, heldPose, piecesAround, poseBetween } from './layerLinks.js';
import { COMBINE, keySpan, playsStraight, poseAt, PROPERTIES, REST_POSE, valueAt } from './keyframes.js';
import { beatTimes, startOf } from './timelineMath.js';
import { aspectRatio } from './videoShape.js';

const ON_TIME = 1e-3;

export function beatBefore(beats, t, every) {
  const time = (n) => (beats.length ? beats[n] : n * APP.steadyBeatSeconds);
  let n = Math.floor((t + ON_TIME) / APP.steadyBeatSeconds);
  if (beats.length) {
    n = beats.findIndex((beat) => beat > t + ON_TIME) - 1;
    if (n === -2) n = beats.length - 1;
  }
  if (n < 0) return null;
  const from = n - (n % every);
  return { since: Math.max(0, t - time(from)), gap: (time(from + every) ?? Infinity) - time(from), turn: from / every };
}

export function repeatedMoment(item, t, { beats, startsAt }) {
  const repeat = REPEATS.find(({ id }) => id === item.repeat);
  const span = repeat && keySpan(item);
  if (!span) return { t, round: 0 };
  if (repeat.every) {
    const beat = beatBefore(beats, startsAt + t, repeat.every);
    return beat ? { t: Math.min(span.from + beat.since, span.to), round: beat.turn + 1 } : { t: span.to, round: 0 };
  }
  if (t <= span.from) return { t, round: 0 };
  const rounds = (t - span.from) / span.length;
  const round = Math.max(0, Math.ceil(rounds - ON_TIME / span.length) - 1);
  const share = Math.min(1, rounds - round);
  if (repeat.id === 'swing') return { t: span.from + (round % 2 ? 1 - share : share) * span.length, round: 0 };
  return { t: span.from + share * span.length, round };
}

const STEPS = new Map(DANCE_MOVES.map((move) => [move.id, {
  ...move, seconds: Math.max(...Object.values(move.tracks).flat().map((point) => point.at)),
  still: { pose: REST_POSE, keys: Object.fromEntries(Object.entries(move.tracks).map(([prop, points]) => [prop, points.map(({ at, v, ease }) => ({ t: at, v, ease }))])) },
}]));

const sized = (prop, v, strength, way) => (prop === 'position' ? [v[0] * strength * way, v[1] * strength]
  : prop === 'rotation' ? [(Math.abs(v[0]) >= 180 ? v[0] : v[0] * strength) * way] : [Math.max(0, 1 + (v[0] - 1) * strength)]);

function dancedPose(pose, dance, beats, now) {
  const move = STEPS.get(dance.id);
  const beat = move && beatBefore(beats, now, dance.every);
  if (!beat) return pose;
  const t = beat.since * Math.max(1, move.seconds / beat.gap);
  const way = move.alternate && beat.turn % 2 ? -1 : 1;
  return Object.fromEntries(PROPERTIES.map((prop) => [prop, move.tracks[prop] ? COMBINE[prop](pose[prop], sized(prop, valueAt(move.still, prop, t), dance.strength, way)) : pose[prop]]));
}

const LONGEST_CHAIN = 12;

export const surroundings = (project) => ({ beats: beatTimes(project), layers: project.layers, ratio: aspectRatio(project.aspect) });

const leadersAt = (item, now, when) => (item.link && (when.chain ?? 0) < LONGEST_CHAIN && when.layers
  ? piecesAround(when.layers, item.link.id, now) : { piece: null, next: null });
const whenLeading = (leader, when) => ({ ...when, startsAt: leader.start, chain: (when.chain ?? 0) + 1 });

export function leaderPose(item, t, when) {
  const now = when.startsAt + t;
  const { piece, next } = leadersAt(item, now, when);
  if (!piece) return null;
  const sits = (one, at) => heldPose(drawnPose(one, at - one.start, whenLeading(one, when)), one.hold, when.ratio);
  if (!next) return sits(piece, now);
  const end = piece.start + piece.duration;
  return poseBetween(sits(piece, end), sits(next, next.start), (now - end) / (next.start - end));
}

export function drawnPose(item, t, when) {
  const shown = repeatedMoment(item, t, when).t;
  const own = item.straight ? Object.fromEntries(PROPERTIES.map((prop) => [prop, valueAt(item, prop, playsStraight(item, prop) ? t : shown)])) : poseAt(item, shown);
  const pose = item.dance ? dancedPose(own, item.dance, when.beats, when.startsAt + t) : own;
  const lead = leaderPose(item, t, when);
  return lead ? followedPose(pose, lead, item.link.from, when.ratio) : pose;
}

export function startsOver(item, a, b, when) {
  if (item.repeat && repeatedMoment(item, a, when).round !== repeatedMoment(item, b, when).round) return true;
  const { piece, next } = leadersAt(item, when.startsAt + a, when);
  if (!piece || next) return false;
  const since = when.startsAt - piece.start;
  return startsOver(piece, a + since, b + since, whenLeading(piece, when));
}

export const poseInProject = (project, item, localT, t) => (item.dance || item.repeat || item.link
  ? drawnPose(item, localT, { ...surroundings(project), startsAt: t - localT }) : poseAt(item, localT));

export const ownPoseInProject = (project, item, localT, t) => poseInProject(project, { ...item, link: null }, localT, t);

export function momentOf(project, item, prop, localT) {
  const span = item.repeat && !playsStraight(item, prop) && keySpan(item);
  if (!span) return localT;
  const startsAt = startOf(project, item.id);
  return Math.min(Math.max(repeatedMoment(item, localT, { beats: beatTimes(project), startsAt }).t, span.from), span.to);
}
