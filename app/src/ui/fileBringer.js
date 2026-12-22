const REASONS = { QuotaExceededError: 'This device is out of space.' };

const reasonFor = (error, name) => REASONS[error.name] ?? (error.name === 'ImportProblem' ? error.message
  : `"${name}" could not be opened. It may be damaged or a kind this device cannot read.`);

export function createFileBringer({ media, notices }) {
  return async function bringIn(files, place, options) {
    const failed = [];
    for (const [i, file] of files.entries()) {
      notices.busy(files.length > 1 ? `Adding ${i + 1} of ${files.length}` : 'Adding');
      try {
        const details = await media.add(file, options);
        place(details);
        if (/gif$/i.test(file.type)) failed.push(`"${details.name}" is a moving GIF, so only its first picture was added.`);
        if (details.soundIsPartial) failed.push(`Part of "${details.name}" could not be read, so it ends early.`);
        if (details.soundUnreadable) failed.push(`The sound in "${details.name}" could not be read, so it is silent.`);
      } catch (error) {
        console.error(error);
        failed.push(reasonFor(error, file.name));
      }
    }
    notices.busy(null);
    if (failed.length) notices.problem(failed.join(' '));
    return !failed.length;
  };
}
