import { projectDatabase } from './projectDatabase.js';

export const HEAVY = ['blob', 'audioBlob'];

export async function readStoredFile(id) {
  try {
    const record = await projectDatabase.loadMedia(id);
    if (!record?.blob) return { record: null };
    if (!record.blob.size) return { isUnreadable: true };
    await Promise.all(HEAVY.map((part) => record[part]?.slice(0, 1).arrayBuffer()));
    return { record };
  } catch (error) {
    console.warn('A file could not be read', error);
    return { isUnreadable: true };
  }
}
