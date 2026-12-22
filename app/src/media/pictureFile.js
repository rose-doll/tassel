import { ImportProblem } from './importProblem.js';

export async function pictureFile(canvas, name, type, quality) {
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, type, quality); });
  if (!blob) throw new ImportProblem(`"${name}" could not be turned into a picture file. Close other apps, then try again.`);
  return blob;
}
