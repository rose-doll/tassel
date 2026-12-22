export const staysAwake = () => Boolean(navigator.wakeLock) && (navigator.standalone !== true || typeof globalThis.Iterator === 'function');

export function attachScreenAwake(page = document, power = navigator.wakeLock) {
  if (!power) return () => {};
  let lock = null;
  let asking = false;

  async function hold() {
    if (asking || page.hidden || (lock && !lock.released)) return;
    asking = true;
    lock = await power.request('screen').catch(() => null);
    asking = false;
  }

  page.addEventListener('visibilitychange', hold);
  page.addEventListener('pointerdown', hold, true);
  hold();
  return () => {
    page.removeEventListener('visibilitychange', hold);
    page.removeEventListener('pointerdown', hold, true);
    lock?.release().catch(() => {});
  };
}
