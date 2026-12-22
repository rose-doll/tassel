const PATIENCE_MS = 30000;

export function createTurns(patienceMs = PATIENCE_MS) {
  let ended = Promise.resolve();
  return async function inTurn(run) {
    const before = ended;
    let end;
    let timer = 0;
    ended = Promise.all([before, new Promise((resolve) => { end = resolve; })]);
    try {
      const free = await Promise.race([before.then(() => true), new Promise((resolve) => { timer = setTimeout(resolve, patienceMs, false); })]);
      clearTimeout(timer);
      if (!free) throw new Error('The last export has not stopped yet. Close Tassel, open it again, then export.');
      return await run();
    } finally {
      end();
    }
  };
}
