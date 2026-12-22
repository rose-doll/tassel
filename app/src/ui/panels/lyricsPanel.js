import { APP } from '../../config/appConfig.js';
import { addTimedLines, keepDraft } from '../../core/lyricLayers.js';
import { isNewTap, lyricLines, timeLyrics } from '../../core/lyricTiming.js';
import { projectDuration } from '../../core/timelineMath.js';
import { panelFrame } from '../controls.js';
import { el } from '../elementBuilder.js';

export function createLyricsPanel({ store, session, player, notices }) {
  const words = el('textarea', { rows: 3, 'aria-label': 'Lyrics, one line at a time', placeholder: 'Paste or type the words, one line per row' });
  const now = el('p', { className: 'lyric-now' });
  const next = el('p', { className: 'lyric-next' });
  words.value = store.project.lyrics.draft;
  words.addEventListener('input', () => store.apply((project) => keepDraft(project, words.value), 'lyrics'));
  words.addEventListener('blur', () => store.endStep());
  let lines = [];
  let marks = null;
  let gone = false;

  const started = () => marks.filter((mark) => mark.words).length;

  function begin() {
    lines = lyricLines(words.value);
    if (!lines.length) { notices.problem('Type or paste some words first.'); return; }
    if (!projectDuration(store.project)) { notices.problem('Add a song or some clips first, so there is something to tap along to.'); return; }
    marks = [];
    player.play();
    refresh();
  }

  function mark(isWords) {
    if (!marks) return;
    const t = Math.max(0, player.time - APP.tapDelaySeconds);
    if (!isNewTap(marks, t)) return;
    marks.push({ t, words: isWords });
    if (isWords && started() > lines.length) finish(); else refresh();
  }

  function finish() {
    const taps = marks;
    marks = null;
    if (player.playing) player.pause();
    const timed = timeLyrics(lines, taps, projectDuration(store.project));
    if (!timed.length) {
      if (!gone) notices.say('No lines were timed. Tap the big button as each line starts.');
      refresh();
      return;
    }
    const left = lines.slice(timed.length);
    store.apply((project) => addTimedLines(project, timed, left.join('\n')));
    notices.say(left.length ? `${timed.length} ${timed.length === 1 ? 'line' : 'lines'} added. ${left.length} still to time.` : 'All your lines are added. Tap one to change its style.');
    if (left.length) refresh(); else if (!gone) session.closePanel();
  }

  const start = el('button', { type: 'button', className: 'main-button', onClick: begin }, 'Play and tap along');
  const tapLine = el('button', { type: 'button', className: 'main-button lyric-tap', 'data-sound': 'none', onClick: () => mark(true) });
  const clear = el('button', { type: 'button', className: 'soft-button', 'data-sound': 'none', onClick: () => mark(false) }, 'Leave a gap');
  const stop = el('button', { type: 'button', className: 'soft-button', onClick: finish }, 'Finish');
  const writing = el('div', {}, words, el('p', { className: 'hint' }, 'It plays from the red line. Tap once as each line starts.'), start);
  const tapping = el('div', { className: 'tapping' }, now, next, tapLine, el('div', { className: 'button-pair' }, clear, stop));

  function refresh() {
    if (document.activeElement !== words) words.value = store.project.lyrics.draft;
    if (marks && !player.playing) { finish(); return; }
    writing.hidden = Boolean(marks);
    tapping.hidden = !marks;
    if (!marks) return;
    const count = started();
    const showing = marks.at(-1)?.words;
    now.textContent = showing ? lines[count - 1] : 'Get ready';
    next.textContent = lines[count] ?? 'Last line';
    tapLine.textContent = count < lines.length ? 'Tap for the next line' : 'Tap to end the last line';
  }
  const onHide = () => { if (document.hidden && marks) finish(); };
  const onLeavePage = () => { if (marks) finish(); };
  document.addEventListener('visibilitychange', onHide, true);
  window.addEventListener('pagehide', onLeavePage, true);
  refresh();
  return {
    node: panelFrame({ title: 'Lyrics', onClose: session.closePanel, body: [writing, tapping] }),
    refresh,
    destroy() {
      gone = true;
      document.removeEventListener('visibilitychange', onHide, true);
      window.removeEventListener('pagehide', onLeavePage, true);
      if (marks) finish();
    },
  };
}
