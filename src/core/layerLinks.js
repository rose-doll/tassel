const RAD = Math.PI / 180;

function carry([x, y], turn, size, ratio) {
  const [cos, sin] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  return [(x * cos - (y / ratio) * sin) * size, (x * ratio * sin + y * cos) * size];
}

const changeSince = (now, from) => ({ turn: now.rotation[0] - from.rotation[0], size: now.scale[0] / Math.max(Math.abs(from.scale[0]), 1e-4) });

export function followedPose(pose, now, from, ratio) {
  const { turn, size } = changeSince(now, from);
  const [x, y] = carry([pose.position[0] - from.position[0], pose.position[1] - from.position[1]], turn, size, ratio);
  return { ...pose, position: [now.position[0] + x, now.position[1] + y], rotation: [pose.rotation[0] + turn], scale: [pose.scale[0] * size] };
}

export function ownStep(step, now, from, ratio) {
  const { turn, size } = changeSince(now, from);
  return carry(step, -turn, 1 / Math.max(Math.abs(size), 1e-4), ratio);
}

export function ownPose(seen, now, from, ratio) {
  const { turn, size } = changeSince(now, from);
  const [x, y] = ownStep([seen.position[0] - now.position[0], seen.position[1] - now.position[1]], now, from, ratio);
  return {
    ...seen, position: [from.position[0] + x, from.position[1] + y], rotation: [seen.rotation[0] - turn], scale: [seen.scale[0] / Math.max(Math.abs(size), 1e-4)],
  };
}

export function heldPose(pose, hold, ratio) {
  if (!hold) return pose;
  const step = carry(hold, pose.rotation[0], pose.scale[0], ratio);
  return { ...pose, position: pose.position.map((v, i) => v + step[i]) };
}
export function keptHold(hold, before, after, ratio) {
  const spot = heldPose(before, hold, ratio).position;
  return carry(spot.map((v, i) => v - after.position[i]), -after.rotation[0], 1 / Math.max(Math.abs(after.scale[0]), 1e-4), ratio);
}

const wholeOf = (layer) => layer.partOf ?? layer.id;
export const piecesOf = (layers, id) => {
  const known = layers.find((layer) => layer.id === id);
  return known ? layers.filter((layer) => wholeOf(layer) === wholeOf(known)) : [];
};

export function piecesAround(layers, id, t) {
  const pieces = piecesOf(layers, id).sort((a, b) => (b.id === id) - (a.id === id) || a.start - b.start);
  const past = pieces.filter(({ start }) => start <= t).sort((a, b) => b.start - a.start);
  const showing = pieces.find(({ start, duration }) => t >= start - 1e-6 && t < start + duration - 1e-6);
  if (showing || !past.length) return { piece: showing ?? pieces[0] ?? null, next: null };
  const next = pieces.filter(({ start }) => start > t).sort((a, b) => a.start - b.start)[0] ?? null;
  return { piece: past[0], next };
}

export function poseBetween(a, b, share) {
  const mix = (from, to) => from.map((v, i) => v + (to[i] - v) * share);
  const turn = ((((b.rotation[0] - a.rotation[0]) % 360) + 540) % 360) - 180;
  return { ...a, position: mix(a.position, b.position), scale: mix(a.scale, b.scale), rotation: [a.rotation[0] + turn * share] };
}

export function possibleLeaders(project, id) {
  const { layers } = project;
  const own = new Set(piecesOf(layers, id).map((piece) => piece.id));
  const leadsTo = (layer, steps = 0) => steps < layers.length + 1
    && (own.has(layer.id) || (Boolean(layer.link) && piecesOf(layers, layer.link.id).some((piece) => leadsTo(piece, steps + 1))));
  return layers.filter((layer) => !leadsTo(layer));
}
