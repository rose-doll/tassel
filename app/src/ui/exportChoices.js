import { EXPORT } from '../config/appConfig.js';
import { SOUND } from '../config/soundSettings.js';
import { isRecommended, megabytesOf, settledChoice, videoSettings } from '../core/exportChoice.js';
import { chips } from './controls.js';
import { el } from './elementBuilder.js';

export function createExportChoices({ aspect, seconds, preferences, canMake, onStart }) {
  const place = EXPORT.bestFor[aspect];
  let choice = settledChoice(preferences.values.exportChoice);
  const rows = [['Size', 'size', EXPORT.sizes], ['Frames each second', 'rate', EXPORT.rates], ['Quality', 'quality', EXPORT.qualities]]
    .map(([title, part, options]) => {
      const row = chips({
        className: 'even export-row', read: () => choice[part], choose: (id) => { choice = { ...choice, [part]: id }; preferences.set('exportChoice', choice); refresh(); },
        options: options.map(({ id, label }) => ({ id, label, content: place && id === EXPORT.recommended[part] ? el('i', { className: 'best-mark', 'aria-hidden': 'true' }) : null })),
      });
      return { part, options, row, node: el('div', { className: 'export-part' }, el('h3', {}, title), row.node) };
    });
  const advice = el('p', { className: 'export-advice' });
  const reset = el('button', { type: 'button', className: 'soft-button', onClick: () => {
    choice = { ...EXPORT.recommended };
    preferences.set('exportChoice', choice);
    refresh();
  } }, place ? `Use the best settings for ${place}` : '');
  const start = el('button', { type: 'button', className: 'main-button', onClick: () => onStart(videoSettings(choice, aspect)) });

  function refresh() {
    rows.forEach(({ row }) => row.refresh());
    const best = isRecommended(choice);
    reset.hidden = best || !place;
    advice.hidden = best && !place;
    advice.classList.toggle('best', best);
    advice.textContent = best ? `Best for ${place}` : EXPORT.notes[choice.size > EXPORT.recommended.size ? 'bigger' : choice.rate > EXPORT.recommended.rate ? 'smoother' : 'other'];
    const size = Math.max(1, Math.round(megabytesOf(videoSettings(choice, aspect), seconds, SOUND.bitrate)));
    start.textContent = `Export, about ${size} MB`;
  }
  refresh();

  async function hideImpossible() {
    const { row, options } = rows[0];
    const possible = await Promise.all(options.map(({ id }) => canMake(videoSettings({ ...choice, size: id }, aspect)).catch(() => false)));
    if (!possible.some(Boolean)) return;
    [...row.node.children].forEach((button, i) => { button.hidden = !possible[i]; });
    if (possible[options.findIndex(({ id }) => id === choice.size)]) return;
    choice = { ...choice, size: options.findLast((_, i) => possible[i]).id };
    refresh();
  }
  hideImpossible();
  return { nodes: [...rows.map(({ node }) => node), advice, start, reset] };
}
