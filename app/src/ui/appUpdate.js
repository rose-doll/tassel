import { UPDATE } from '../config/appConfig.js';
import { updateStep } from '../core/updateRules.js';

const PROBLEMS = {
  others: 'Close the other Tassel windows first.',
  busy: 'Tassel is still working. Try again in a moment.',
};
const REOPENS = ['switched', 'agreed'];
const UNFINISHED = 'The update did not finish. Close Tassel, then open it again.';

export function createAppUpdate({ version, notices, isFree, reopen, limits = UPDATE }) {
  let reopening = 0;
  const nextStep = (mark) => updateStep({ isReady: version.isReady, isReplaced: version.isReplaced, isFree: isFree(), mark });

  function reopenUntilGone() {
    if (reopening) return;
    reopening = setInterval(reopen, limits.reopenSeconds * 1000);
    reopen();
  }

  async function run(step) {
    if (step === 'reopen') { reopenUntilGone(); return 'switched'; }
    notices.busy('Updating Tassel');
    const work = step === 'finish' ? version.finishSwitch : version.switchOver;
    const outcome = await work().catch((error) => { console.error(error); return 'failed'; });
    if (REOPENS.includes(outcome)) reopenUntilGone(); else notices.busy(null);
    return outcome;
  }

  const off = version.subscribe(() => { if (nextStep() === 'reopen') reopenUntilGone(); });
  return {
    get isWanted() { return version.isReady; },
    subscribe: version.subscribe,
    async switchAtStart() {
      try {
        await version.find();
        const step = nextStep(version.markAtStart);
        return step !== 'wait' && REOPENS.includes(await run(step));
      } catch (error) {
        console.warn('The check for a new version did not finish', error);
        return false;
      }
    },
    keepLooking: () => version.keepLooking().catch((error) => console.warn('Offline use is not available', error)),
    async switchNow() {
      const step = nextStep();
      if (step === 'wait') return;
      const outcome = await run(step);
      if (outcome !== 'gone' && !REOPENS.includes(outcome)) notices.problem(PROBLEMS[outcome] ?? UNFINISHED);
    },
    destroy() {
      off();
      clearInterval(reopening);
      version.stop();
    },
  };
}
