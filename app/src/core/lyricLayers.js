import { createText } from './projectModel.js';

export const keepDraft = (project, draft) =>
  (project.lyrics.draft === draft ? project : { ...project, lyrics: { ...project.lyrics, draft } });

export function addTimedLines(project, timed, draft) {
  if (!timed.length) return project;
  const model = project.layers.find((layer) => layer.kind === 'text');
  const look = model ? { style: model.style, pose: { ...model.pose, rotation: [0] }, letterMotion: model.letterMotion, letterExit: model.letterExit } : {};
  const added = timed.map((line) => ({ ...createText(line.text, line.start), duration: line.duration, ...look }));
  const [{ start }] = timed;
  const layers = project.layers.map((layer) => (
    layer.id === project.lyrics.lastLineId && layer.start < start && layer.start + layer.duration > start
      ? { ...layer, duration: start - layer.start } : layer));
  return { ...project, layers: [...layers, ...added], lyrics: { draft, lastLineId: draft ? added.at(-1).id : null } };
}
