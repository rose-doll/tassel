import { leaderPose, poseInProject, surroundings } from './itemMotion.js';
import { mapValues } from './keyframes.js';
import { followedPose, keptHold, piecesOf } from './layerLinks.js';
import { updateItem } from './projectEdits.js';
import { aspectRatio } from './videoShape.js';

const layerOf = (project, id) => project.layers.find((layer) => layer.id === id);

export function unlink(project, id, t) {
  const item = layerOf(project, id);
  const lead = item?.link && leaderPose(item, t - item.start, { ...surroundings(project), startsAt: item.start });
  if (!item?.link) return project;
  if (!lead) return updateItem(project, id, (it) => ({ ...it, link: null }));
  const ratio = aspectRatio(project.aspect);
  const at = (patch) => followedPose({ ...item.pose, ...patch }, lead, item.link.from, ratio);
  return updateItem(project, id, (it) => ({
    ...['position', 'rotation', 'scale'].reduce((result, prop) => mapValues(result, prop, (v) => at({ [prop]: v })[prop]), it), link: null,
  }));
}

export function linkTo(project, id, leaderId, t) {
  const free = unlink(project, id, t);
  const { position, rotation, scale } = leaderPose({ link: { id: leaderId } }, t, { ...surroundings(free), startsAt: 0 });
  return updateItem(free, id, (it) => ({ ...it, link: { id: leaderId, from: { position, rotation, scale } } }));
}

export function releaseFollowers(project, leaderId, t) {
  const other = piecesOf(project.layers, leaderId).find(({ id }) => id !== leaderId);
  return project.layers.filter((layer) => layer.link?.id === leaderId).reduce((result, { id }) => (other
    ? updateItem(result, id, (it) => ({ ...it, link: { ...it.link, id: other.id } })) : unlink(result, id, t)), project);
}

export function changeJoint(project, id, change, t) {
  const next = updateItem(project, id, change);
  const [before, after] = [project, next].map((version) => {
    const item = layerOf(version, id);
    return item && poseInProject(version, item, t - item.start, t);
  });
  return before ? updateItem(next, id, (item) => ({ ...item, hold: keptHold(item.hold, before, after, aspectRatio(project.aspect)) })) : next;
}
