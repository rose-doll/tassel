import { isHomeScreenAdviceWanted } from '../core/menuCardRules.js';
import { isAppleTouch, isInstalled } from './deviceKind.js';
import { adviceCard } from './menuCards.js';

export const createHomeScreenAdvice = () => ({
  source: { isWanted: isHomeScreenAdviceWanted({ isAppleTouch: isAppleTouch(), isInstalled: isInstalled() }), subscribe: () => () => {} },
  node: adviceCard({
    label: 'Add to Home Screen',
    title: 'Add Tassel to your Home Screen first.',
    lines: [
      'Tap Share, then Add to Home Screen, and open Tassel from there. If you cannot see Share, look in the browser menu.',
      'The browser can delete edits made here if you do not open Tassel for a week. To move them, back them up, then open the backup in the installed app.',
    ],
  }),
});
