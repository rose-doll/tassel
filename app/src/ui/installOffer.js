import { isInstallWanted } from '../core/menuCardRules.js';
import { createSignal } from '../state/changeSignal.js';
import { isInstalled } from './deviceKind.js';

export function createInstallOffer({ notices, page = window, isRunningInstalled = isInstalled }) {
  const signal = createSignal();
  let offer = null;
  let isUsed = false;

  function onOffer(event) {
    if (!isUsed) offer = event;
    signal.notify();
  }
  function finish() {
    isUsed = true;
    offer = null;
    signal.notify();
  }

  page.addEventListener('beforeinstallprompt', onOffer);
  page.addEventListener('appinstalled', finish);
  return {
    get isWanted() { return isInstallWanted({ hasOffer: Boolean(offer), isUsed, isInstalled: isRunningInstalled() }); },
    subscribe: signal.subscribe,
    async accept() {
      const current = offer;
      if (!current) return;
      finish();
      try {
        await current.prompt();
      } catch (error) {
        console.warn('The install window did not open', error);
        notices.problem('The install window did not open. Look for Install or Add to Home screen in your browser menu.');
      }
    },
    destroy() {
      page.removeEventListener('beforeinstallprompt', onOffer);
      page.removeEventListener('appinstalled', finish);
      signal.clear();
    },
  };
}
