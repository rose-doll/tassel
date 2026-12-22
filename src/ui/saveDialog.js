import { projectDuration } from '../core/timelineMath.js';
import { ExportInterrupted } from '../export/exportInterrupted.js';
import { canMakeVideo, exportVideo } from '../export/videoExporter.js';
import { askBeforeLosing } from './choiceDialog.js';
import { createExportChoices } from './exportChoices.js';
import { createExportWatch } from './exportWatch.js';
import { iconButton } from './controls.js';
import { showDialog } from './dialogStack.js';
import { el } from './elementBuilder.js';
import { fileNameOf, handOffButtons } from './fileHandOff.js';
import { closeSoftly } from './motion.js';
import { eyepatch, tassel } from './ornaments.js';
import { createResultPlayer } from './resultPlayer.js';
import { staysAwake } from './screenAwake.js';

const URL_LIFETIME_MS = 60000;
const POSTER_HEIGHT = 720;

export function openSaveDialog({ store, player, media, notices, sounds, preferences }) {
  const { project } = store;
  if (!project.clips.length && !project.layers.length) { notices.problem('Add a clip, picture or text first, then export.'); return; }
  player.pause();
  const stopper = new AbortController();
  const body = el('div', { className: 'save-body' });
  const dialog = el('dialog', { className: 'save-dialog', 'aria-label': 'Export video' }, body);
  let resultUrl = null;
  let resultPlayer = null;
  let poster = null;

  let waiting = false;
  async function close() {
    const working = Boolean(dialog.dataset.working);
    const leave = (!waiting && !working) || await askBeforeLosing(working ? {
      title: 'Stop exporting?', keep: 'Keep going', lose: 'Stop',
      detail: 'You will have to start the export again. Your edit will not change.',
    } : {
      title: 'Your video is not saved yet', keep: 'Go back', lose: 'Close without saving',
      detail: 'Save the video first, or export it again later. Your edit will not change.',
    });
    if (leave && !(working && waiting)) closeSoftly(dialog);
  }
  dialog.addEventListener('close', () => {
    stopper.abort();
    resultPlayer?.destroy();
    if (resultUrl) setTimeout(URL.revokeObjectURL, URL_LIFETIME_MS, resultUrl);
    player.rest(false);
    dialog.remove();
  });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });

  const show = (...content) => body.replaceChildren(...content);
  const heading = (text) => el('header', {}, el('h2', {}, text), iconButton('close', 'Close', close));

  function showDone(blob) {
    sounds.play('done');
    const file = new File([blob], fileNameOf(project.name, '.mp4'), { type: 'video/mp4' });
    waiting = true;
    resultUrl = URL.createObjectURL(blob);
    resultPlayer = createResultPlayer(resultUrl, { poster, shape: player.frame });
    show(heading('Your video is ready'), resultPlayer.node,
      ...handOffButtons({ file, url: resultUrl, appleLabel: 'Save to Photos or share', notices, onKept: () => { waiting = false; } }));
  }

  function showProblem(error) {
    console.error(error);
    sounds.play('problem');
    show(heading('Export failed'), eyepatch(), el('p', {}, 'Your edit is safe. Try again, or choose a smaller size.'),
      el('p', { className: 'hint' }, error.message),
      el('button', { type: 'button', className: 'main-button', onClick: showChoices }, 'Try again'));
  }

  function showInterrupted(settings) {
    sounds.play('problem');
    show(heading('The export stopped'), eyepatch(),
      el('p', {}, 'This happens when you leave Tassel or lock the phone during an export. Your edit is safe.'),
      el('p', { className: 'hint' }, staysAwake() ? 'Keep Tassel open this time. The screen will stay on.' : 'Keep Tassel open this time, and tap the screen sometimes so it does not turn off.'),
      el('button', { type: 'button', className: 'main-button', onClick: () => start(settings) }, 'Make it again'));
  }

  async function agreeToGaps() {
    const missing = media.missingFrom(project);
    const silent = await media.unreadableSoundsIn(project);
    if (stopper.signal.aborted) return false;
    return (!missing.length && !silent.length) || askBeforeLosing({
      title: missing.length ? 'Some files are missing' : 'Some sounds cannot be read', keep: 'Go back', lose: 'Export anyway',
      detail: [
        missing.length && `These would be black or silent in your video: ${missing.join(', ')}.`,
        silent.length && `Some or all of the sound in these cannot be read, so that part would be silent in your video: ${silent.join(', ')}.`,
        'Add them again to fix it.',
      ].filter(Boolean).join(' '),
    });
  }

  async function start(settings) {
    const figure = el('p', { className: 'save-figure' }, '0%');
    const thread = el('div', { className: 'thread', role: 'progressbar', 'aria-label': 'Making your video', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 },
      el('div', { className: 'thread-fill' }), tassel('thread-tassel'));
    show(heading('Making your video'), figure, thread, el('p', { className: 'hint' }, staysAwake() ? 'The screen will stay on. Keep Tassel open and do not lock your phone until it finishes.' : 'Keep Tassel open until it finishes, and tap the screen sometimes so it does not turn off.'));
    dialog.dataset.working = 'yes';
    poster = player.snapshot(POSTER_HEIGHT);
    player.rest(true);
    const attempt = new AbortController();
    stopper.signal.addEventListener('abort', () => attempt.abort(), { once: true });
    let watch = null;
    try {
      if (!(await agreeToGaps())) { showChoices(); return; }
      watch = createExportWatch();
      const blob = await Promise.race([watch.interrupted, exportVideo({
        project, media, settings, signal: attempt.signal,
        onProgress(done) {
          if (attempt.signal.aborted) return;
          watch.moved();
          const percent = Math.round(done * 100);
          thread.style.setProperty('--done', done);
          thread.setAttribute('aria-valuenow', percent);
          figure.textContent = `${percent}%`;
        },
      })]);
      showDone(blob);
    } catch (error) {
      attempt.abort();
      if (stopper.signal.aborted) return;
      if (watch?.left && error instanceof ExportInterrupted) { console.warn(error); showInterrupted(settings); } else showProblem(error);
    } finally {
      watch?.stop();
      delete dialog.dataset.working;
      if (!stopper.signal.aborted) player.rest(false);
    }
  }

  function showChoices() {
    const choices = createExportChoices({ aspect: project.aspect, seconds: projectDuration(project), preferences, canMake: canMakeVideo, onStart: start });
    show(heading('Export video'), ...choices.nodes);
  }

  showChoices();
  showDialog(dialog);
}
