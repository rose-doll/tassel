import { copyOfProject, newId } from '../core/projectModel.js';
import { upgradeProject } from '../core/projectUpgrade.js';
import { BackupProblem, packBackup, unpackBackup } from './backupFile.js';
import { holdEdit } from './editLock.js';
import { projectDatabase } from './projectDatabase.js';

const HEAVY = ['blob', 'audioBlob'];
const isPicture = (url) => typeof url === 'string' && url.startsWith('data:image/');

export async function backUp(ids) {
  const projects = (await Promise.all(ids.map((id) => projectDatabase.loadProject(id)))).filter(Boolean);
  const details = new Map(projects.flatMap((project) => Object.values(project.media).map((entry) => [entry.id, entry])));
  const blobs = {};
  const media = [];
  const missing = [];
  for (const [id, { name }] of details) {
    const record = await projectDatabase.loadMedia(id);
    if (!record) { missing.push(name); continue; }
    const same = record.audioBlob === record.blob || (record.audioBlob?.size === record.blob.size && record.audioBlob?.type === record.blob.type);
    media.push({ id, strip: record.strip ?? null, soundIsFile: Boolean(same) });
    HEAVY.filter((part) => record[part] && !(part === 'audioBlob' && same)).forEach((part) => { blobs[`${id}/${part}`] = record[part]; });
  }
  return { file: packBackup({ projects, media }, blobs), missing };
}

function checked(saved) {
  const whole = saved && ['clips', 'layers', 'songs'].every((lane) => Array.isArray(saved[lane])) && saved.media && saved.aspect;
  if (!whole) throw new BackupProblem('This backup is damaged and could not be opened.');
  const { project, tooNew } = upgradeProject(saved);
  if (tooNew) throw new BackupProblem('This backup came from a newer Tassel. Go online, close and reopen the app, then try again.');
  return { ...project, id: String(project.id), name: String(project.name).slice(0, 60), cover: isPicture(project.cover) ? project.cover : null };
}

async function bringBackFiles(project, records, blobs) {
  for (const id of Object.keys(project.media)) {
    const record = records.get(id);
    const blob = blobs[`${id}/blob`];
    if (!record || !blob || (await projectDatabase.loadMedia(id))?.blob?.size === blob.size) continue;
    const strip = isPicture(record.strip?.url) ? { url: record.strip.url, count: Number(record.strip.count) || 1 } : null;
    await projectDatabase.saveMedia({ id, name: String(project.media[id].name), blob, strip, audioBlob: record.soundIsFile ? blob : blobs[`${id}/audioBlob`] ?? null });
  }
}

export async function restore(file, onProgress = () => {}) {
  const { list, blobs } = await unpackBackup(file);
  const projects = (list.projects ?? []).map(checked);
  if (!projects.length) throw new BackupProblem('There are no edits in this backup.');
  const records = new Map((list.media ?? []).map((record) => [record.id, record]));
  const release = await holdEdit(`restore-${newId()}`);
  const names = [];
  try {
    for (const [i, project] of projects.entries()) {
      onProgress(i + 1, projects.length);
      const saved = await projectDatabase.listProjects();
      const back = saved.some(({ id }) => id === project.id) ? copyOfProject(project, saved.map(({ name }) => name)) : project;
      await bringBackFiles(back, records, blobs);
      await projectDatabase.saveProject(back);
      names.push(back.name);
    }
  } finally {
    await release?.();
  }
  return names;
}
