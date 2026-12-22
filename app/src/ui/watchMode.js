import { projectDuration } from '../core/timelineMath.js';
import { iconButton } from './controls.js';
import { el } from './elementBuilder.js';

const STEP = 0.01;

export function createWatchMode(node, { session, player, store }) {
  const seek = el('input', { type: 'range', className: 'watch-seek', min: 0, step: STEP, 'aria-label': 'Move through your edit' });
  seek.addEventListener('input', () => player.seek(Number(seek.value)));
  const button = iconButton('expand', 'Full screen', () => session.watch(!session.state.watching));
  const close = iconButton('shrink', 'Leave full screen', () => session.watch(false));

  function refresh() {
    const { watching } = session.state;
    node.classList.toggle('watching', watching);
    if (!watching) return;
    seek.max = projectDuration(store.project);
    seek.value = player.time;
    seek.style.setProperty('--to', `${(player.time / Math.max(projectDuration(store.project), STEP)) * 100}%`);
  }
  const onKey = (event) => { if (event.key === 'Escape' && session.state.watching) session.watch(false); };
  document.addEventListener('keydown', onKey);
  const unsubscribe = session.subscribe(refresh);
  return { button, close, seek, refresh, destroy() { unsubscribe(); document.removeEventListener('keydown', onKey); } };
}
