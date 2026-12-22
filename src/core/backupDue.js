const DAY_MS = 86400000;

export const notBackedUp = (projects, kept) => projects.filter(({ id, updatedAt }) => updatedAt !== kept[id]);

const isThing = (value) => typeof value === 'object' && value !== null;

export function backupState(projects, saved, now) {
  const kept = isThing(saved?.kept) ? saved.kept : {};
  const since = Number.isFinite(saved?.since) ? saved.since : now;
  const listed = new Set(projects.map(({ id }) => id));
  const stillKept = Object.fromEntries(Object.entries(kept).filter(([id]) => listed.has(id)));
  const waiting = notBackedUp(projects, stillKept).length;
  return { kept: stillKept, since: waiting ? Math.min(since, now) : null };
}

export const isBackupDue = ({ since }, now, days) => since !== null && now - since >= days * DAY_MS;
