export const PROJECT_VERSION = 5;

const everyItem = (project, change) => ({
  ...project,
  clips: project.clips.map(change), layers: project.layers.map(change), songs: project.songs.map(change),
});

const STEPS = {
  1: (project) => everyItem(project, (item) => ({
    muted: false, fadeIn: 0, fadeOut: 0,
    ...(item.pose ? { pivot: [0.5, 0.5], flipped: false } : {}),
    ...item,
  })),
  2: (project) => ({
    lyrics: { draft: '', lastLineId: null },
    ...everyItem(project, (item) => (item.pose ? { move: null, ...item } : item)),
  }),
  3: (project) => ({
    ...everyItem(project, (item) => (item.pose ? {
      repeat: null, dance: null, pages: null, crop: null, link: null, ...(item.kind === 'text' ? { letterExit: 'none', wordColours: {} } : {}), ...item, effects: item.effects.map((effect) => (effect.type === 'bofu' ? { ...effect, type: 'greenDusk' } : effect)),
    } : item)),
    songs: project.songs.map((song) => ({ followed: true, ...song })),
  }),
  4: (project) => ({ tappedBeat: null, ...project }),
};

export function upgradeProject(saved) {
  let project = saved;
  let version = saved.version ?? 1;
  if (version > PROJECT_VERSION) return { project: saved, tooNew: true };
  while (version < PROJECT_VERSION) {
    project = STEPS[version](project);
    version += 1;
  }
  return { project: { ...project, version }, tooNew: false };
}
