import { waysToKeep } from '../core/waysToKeep.js';
import { isApple, isInstalled } from './deviceKind.js';
import { el } from './elementBuilder.js';

export function handOffButtons({ file, url, appleLabel, notices, onKept, onShared = isApple() ? onKept : () => {} }) {
  const onApple = isApple();
  const ways = waysToKeep({ canShare: Boolean(navigator.canShare?.({ files: [file] })), onApple, installed: isInstalled() });
  const otherWay = ways.includes('download') ? `Tap "${onApple ? 'Download' : 'Save to this device'}" instead.` : 'Tap the button again.';
  const share = () => navigator.share({ files: [file] }).then(onShared).catch((error) => {
    if (error.name !== 'AbortError') notices.problem(`Sharing did not open. ${otherWay}`);
  });
  const keep = () => {
    if (!onApple) notices.say('Saving to this device. It is usually in your Downloads folder.');
    onKept();
  };
  const buttons = {
    share: (className) => el('button', { type: 'button', className, onClick: share }, onApple ? appleLabel : 'Share'),
    download: (className) => el('a', { className, href: url, download: file.name, onClick: keep }, onApple ? 'Download' : 'Save to this device'),
  };
  return ways.map((way, i) => buttons[way](i ? 'soft-button' : 'main-button'));
}

export const fileNameOf = (name, ending) => `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'edit'}${ending}`;
