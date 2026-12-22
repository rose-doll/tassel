export const OWN_FONT = 'font-';
export const isOwnFont = (id) => typeof id === 'string' && id.startsWith(OWN_FONT);

const shownBy = (item) => (isOwnFont(item.style?.font) ? [item.style.font] : item.pages?.ids ?? [item.mediaId]);

export function usedMediaIds(project) {
  const used = new Set([...project.clips, ...project.layers, ...project.songs].flatMap(shownBy));
  for (const id of used) { if (project.media[id]?.madeFrom) used.add(project.media[id].madeFrom); }
  return used;
}

export function withoutUnusedMedia(project) {
  const used = usedMediaIds(project);
  const unusedIds = Object.keys(project.media).filter((id) => !used.has(id));
  const media = Object.fromEntries(Object.entries(project.media).filter(([id]) => used.has(id)));
  return { project: unusedIds.length ? { ...project, media } : project, unusedIds };
}
