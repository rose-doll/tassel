import { checkProject, isPicture, nameOf } from '../core/projectCheck.js';
import { isOwnFont } from '../core/projectMedia.js';
import { copyOfProject, newId } from '../core/projectModel.js';
import { BackupProblem, packBackup, unpackBackup } from './backupFile.js';
import { holdEdit, whileNothingElseRestores } from './editLock.js';
import { projectDatabase } from './projectDatabase.js';
import { HEAVY, readStoredFile } from './storedFile.js';

const REASONS = {
  damaged: 'This backup is damaged and could not be opened.',
  newer: 'This backup came from a newer Tassel. Go online, tap Update on the main menu when it appears, then try again.',
};

const favouriteFonts = (choices) => (choices?.favourites?.fonts ?? []).filter(isOwnFont);

export async function backUp(ids, choices = null) {
  const saved = (await Promise.all(ids.map((id) => projectDatabase.loadProject(id)))).filter(Boolean);
  const projects = saved.filter((project) => checkProject(project).problem !== 'damaged');
  const leftOut = saved.filter((project) => !projects.includes(project)).map(nameOf);
  if (!projects.length) throw new BackupProblem('These edits are damaged and could not be backed up.');
  const details = new Map(projects.flatMap((project) => Object.entries(project.media ?? {})));
  const extraFonts = favouriteFonts(choices).filter((id) => !details.has(id));
  extraFonts.forEach((id) => details.set(id, {}));
  const blobs = {};
  const media = [];
  const missing = [];
  const unreadable = new Map();
  for (const [id, entry] of details) {
    const name = entry?.name ?? (isOwnFont(id) ? 'a font' : 'a file');
    const { record, isUnreadable } = await readStoredFile(id);
    if (isUnreadable) { unreadable.set(id, name); continue; }
    if (!record && extraFonts.includes(id)) continue;
    if (!record) { missing.push(name); continue; }
    const same = record.audioBlob === record.blob || (record.audioBlob?.size === record.blob.size && record.audioBlob?.type === record.blob.type);
    media.push({ id, ...(isOwnFont(id) ? { name: record.name } : {}), strip: record.strip ?? null, soundIsFile: Boolean(same) });
    HEAVY.filter((part) => record[part] && !(part === 'audioBlob' && same)).forEach((part) => { blobs[`${id}/${part}`] = record[part]; });
  }
  const isComplete = (project) => !Object.keys(project.media ?? {}).some((id) => unreadable.has(id));
  if (unreadable.size && !media.length && !projects.some(isComplete)) throw new Error('No files could be read');
  const kept = Object.fromEntries(projects.filter(isComplete).map(({ id, updatedAt }) => [id, updatedAt]));
  return { file: packBackup({ projects, media, ...(choices ? { choices } : {}) }, blobs), missing, unreadable: [...unreadable.values()], leftOut, kept };
}

function opened(saved) {
  const { project, problem } = checkProject(saved);
  if (problem) throw new BackupProblem(REASONS[problem]);
  return { ...project, id: String(project.id), name: nameOf(project), cover: isPicture(project.cover) ? project.cover : null };
}

async function bringBackFiles(project, records, blobs, onSaved) {
  for (const id of Object.keys(project.media)) {
    const record = records.get(id);
    const blob = blobs[`${id}/blob`];
    if (!record || !blob?.size) continue;
    const here = await readStoredFile(id);
    if (here.record) continue;
    const strip = isPicture(record.strip?.url) ? { url: record.strip.url, count: Number(record.strip.count) || 1 } : null;
    await projectDatabase.saveMedia({ id, name: String(project.media[id].name), blob, strip, audioBlob: record.soundIsFile ? blob : blobs[`${id}/audioBlob`] ?? null });
    if (!here.isUnreadable) onSaved(id);
  }
}

async function bringBackFonts(records, blobs) {
  for (const [id, { name }] of records) {
    const blob = blobs[`${id}/blob`];
    if (isOwnFont(id) && blob?.size && !(await readStoredFile(id)).record) await projectDatabase.saveMedia({ id, name: String(name ?? 'My font').slice(0, 40), blob, addedAt: Date.now() });
  }
}

async function bringBackEdit(saved, records, blobs) {
  const project = opened(saved);
  const here = await projectDatabase.listProjects();
  const back = here.some(({ id }) => id === project.id) ? copyOfProject(project, here.map(({ name }) => name)) : project;
  const added = [];
  try {
    await bringBackFiles(back, records, blobs, (id) => added.push(id));
    await projectDatabase.saveProject(back);
  } catch (error) {
    await projectDatabase.deleteUnlistedMedia(added).catch((problem) => console.warn('Leftover files were not cleared', problem));
    throw error;
  }
  return back.name;
}

async function bringBackAll({ projects, choices }, records, blobs, onProgress, onChoices) {
  const release = await holdEdit(`restore-${newId()}`);
  const names = [];
  const leftOut = [];
  const errors = [];
  try {
    for (const [i, saved] of projects.entries()) {
      onProgress(i + 1, projects.length);
      try {
        names.push(await bringBackEdit(saved, records, blobs));
      } catch (error) {
        console.error(error);
        leftOut.push(nameOf(saved));
        errors.push(error);
      }
    }
    if (choices) {
      await bringBackFonts(records, blobs).catch((error) => console.warn('Fonts were not brought back', error));
      onChoices(choices);
    }
  } finally {
    await release?.();
  }
  const isFull = errors.some(({ name }) => name === 'QuotaExceededError');
  if (!names.length) throw errors.find(({ name }) => name === 'QuotaExceededError') ?? errors[0];
  return { names, leftOut, isFull };
}

export async function restore(file, onProgress = () => {}, onChoices = () => {}, onWait = () => {}) {
  const { list, blobs } = await unpackBackup(file);
  const { projects, media = [] } = list;
  if (!Array.isArray(projects) || !Array.isArray(media)) throw new BackupProblem(REASONS.damaged);
  if (!projects.length) throw new BackupProblem('There are no edits in this backup.');
  const records = new Map(media.filter((record) => typeof record?.id === 'string').map((record) => [record.id, record]));
  return whileNothingElseRestores(() => bringBackAll(list, records, blobs, onProgress, onChoices), onWait);
}
