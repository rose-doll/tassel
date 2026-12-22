const MARK = 'TASSEL01';
const START = MARK.length + 4;
export const BACKUP_TYPE = 'application/octet-stream';
export const BACKUP_ENDING = '.tassel';

export class BackupProblem extends Error {
  name = 'BackupProblem';
}

export function packBackup(list, blobs) {
  const files = Object.entries(blobs).map(([name, blob]) => ({ name, type: blob.type, size: blob.size }));
  const text = new TextEncoder().encode(JSON.stringify({ ...list, files }));
  const length = new DataView(new ArrayBuffer(4));
  length.setUint32(0, text.length);
  return new Blob([MARK, length.buffer, text, ...Object.values(blobs)], { type: BACKUP_TYPE });
}

export async function unpackBackup(file) {
  const head = await file.slice(0, START).arrayBuffer();
  if (head.byteLength < START || new TextDecoder().decode(head.slice(0, MARK.length)) !== MARK) {
    throw new BackupProblem(`That is not a Tassel backup. Its name ends in ${BACKUP_ENDING}.`);
  }
  const length = new DataView(head).getUint32(MARK.length);
  let list;
  try {
    list = JSON.parse(await file.slice(START, START + length).text());
  } catch {
    throw new BackupProblem('This backup is damaged and could not be opened.');
  }
  const { files = [] } = list ?? {};
  const listed = Array.isArray(files) && files.every((entry) => Number.isInteger(entry?.size) && entry.size >= 0);
  if (!list || !listed) throw new BackupProblem('This backup is damaged and could not be opened.');
  let at = START + length;
  const blobs = Object.fromEntries(files.map(({ name, type, size }) => {
    const blob = file.slice(at, at + size, type);
    at += size;
    return [name, blob];
  }));
  if (at !== file.size) throw new BackupProblem('This backup is not complete. Try copying the file again.');
  return { list, blobs };
}
