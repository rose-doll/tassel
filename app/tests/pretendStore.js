import { projectDatabase } from '../src/storage/projectDatabase.js';

const STILL_OPEN_MS = 5000;
const idOf = (subject) => subject?.id ?? subject;
const pretences = Object.fromEntries(['loadProject', 'loadMedia', 'saveProject'].map((method) => {
  const real = projectDatabase[method];
  const answers = new Map();
  projectDatabase[method] = (subject) => (answers.has(idOf(subject)) ? answers.get(idOf(subject))(subject, real) : real(subject));
  return [method, answers];
}));

export async function whilePretending(method, answers, run) {
  const entries = Object.entries(answers);
  entries.forEach(([id, answer]) => pretences[method].set(id, answer));
  try { return await run(); } finally { entries.forEach(([id]) => pretences[method].delete(id)); }
}

export const whileStored = (edits, run) => whilePretending('loadProject', Object.fromEntries(edits.map((edit) => [edit.id, async () => edit])), run);
export const outOfSpace = async () => { throw new DOMException('full', 'QuotaExceededError'); };
export const lostRecord = async () => { throw new DOMException('lost', 'UnknownError'); };
export const brokenBlob = { size: 9, slice: () => ({ arrayBuffer: () => Promise.reject(new Error('gone')) }) };

export async function withOwnStore(name, run) {
  try { return await run(); } finally {
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = resolve;
      request.onerror = () => reject(request.error);
      request.onblocked = () => setTimeout(reject, STILL_OPEN_MS, new Error('The test store is still open'));
    });
  }
}
