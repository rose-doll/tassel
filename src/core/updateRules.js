const MINUTE_MS = 60000;

export const isTimeToLook = (lastLooked, now, minutes) => lastLooked === null || now < lastLooked || now - lastLooked >= minutes * MINUTE_MS;

export const isVersionReady = ({ isReplaced, waiting, active }) => isReplaced || Boolean(waiting && active);

export function updateStep({ isReady, isReplaced, isFree, mark = null }) {
  if (!isFree) return 'wait';
  if (isReplaced || (mark === 'agreed' && !isReady)) return 'reopen';
  if (!isReady) return 'wait';
  if (mark === 'agreed') return 'finish';
  return mark ? 'wait' : 'switch';
}
