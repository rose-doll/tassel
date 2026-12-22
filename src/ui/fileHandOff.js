import { el } from './elementBuilder.js';

const fromHomeScreen = () => matchMedia('(display-mode: standalone)').matches;

export function handOffButtons({ file, url, shareLabel, notices, onKept }) {
  const canShare = navigator.canShare?.({ files: [file] });
  const onlyShare = canShare && fromHomeScreen();
  const share = () => navigator.share({ files: [file] }).then(onKept).catch((error) => {
    if (error.name !== 'AbortError') notices.problem(onlyShare ? 'Sharing did not open. Tap the button again.' : 'Sharing did not open. Use the download button.');
  });
  return [
    canShare && el('button', { type: 'button', className: 'main-button', onClick: share }, shareLabel),
    !onlyShare && el('a', { className: canShare ? 'soft-button' : 'main-button', href: url, download: file.name, onClick: onKept }, 'Download'),
  ].filter(Boolean);
}

export const fileNameOf = (name, ending) => `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'edit'}${ending}`;
