const LEAVE_MS = 170;
const RESIZE = { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
const NOTICEABLE = 0.03;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function leaveSoftly(node) {
  if (calm()) return Promise.resolve();
  node.classList.add('leaving');
  return new Promise((resolve) => { setTimeout(resolve, LEAVE_MS); });
}

export async function closeSoftly(dialog, answer) {
  if (dialog.classList.contains('leaving')) return;
  await leaveSoftly(dialog);
  if (dialog.open) dialog.close(answer);
}

export function glideFromWidth(node, before, after) {
  if (!before || calm() || Math.abs(before / after - 1) < NOTICEABLE) return;
  node.animate([{ transform: `scale(${before / after})` }, { transform: 'none' }], RESIZE);
}
