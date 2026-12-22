import { whileNoEditIsOpen } from './editLock.js';
import { projectDatabase } from './projectDatabase.js';

export async function sweepMedia() {
  try {
    await whileNoEditIsOpen(() => projectDatabase.deleteUnlistedMedia());
  } catch (error) {
    console.warn('Leftover files were not cleared', error);
  }
}
