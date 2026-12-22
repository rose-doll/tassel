import { projectDuration } from '../core/timelineMath.js';
import { canMakeVideo, exportVideo } from '../export/videoExporter.js';
import { askBeforeLosing } from './choiceDialog.js';
import { createExportChoices } from './exportChoices.js';
import { createExportWatch } from './exportWatch.js';
import { iconButton } from './controls.js';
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
      title: 'Stop making your video?', keep: 'Keep going', lose: 'Stop',
      detail: 'It would start from the beginning next time. Your edit itself is safe either way.',
    } : {
      title: 'Your video is not kept yet', keep: 'Go back', lose: 'Close without it',
      detail: 'Save it to Photos or download it first. Your edit itself is safe either way.',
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
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); if (!dialog.dataset.working) close(); });

  const show = (...content) => body.replaceChildren(...content);
  const heading = (text) => el('header', {}, el('h2', {}, text), iconButton('close', 'Close', close));

  function showDone(blob) {
    sounds.play('done');
    const file = new File([blob], fileNameOf(project.name, '.mp4'), { type: 'video/mp4' });
    waiting = true;
    resultUrl = URL.createObjectURL(blob);
    resultPlayer = createResultPlayer(resultUrl, { poster, shape: player.frame });
    show(heading('Your edit is ready'), resultPlayer.node,
      ...handOffButtons({ file, url: resultUrl, shareLabel: 'Save to Photos or share', notices, onKept: () => { waiting = false; } }));
  }

  function showProblem(error) {
    console.error(error);
    sounds.play('problem');
    show(heading('That did not work'), eyepatch(), el('p', {}, 'Your edit is safe. Try again, or choose the smaller size.'),
      el('p', { className: 'hint' }, error.message),
      el('button', { type: 'button', className: 'main-button', onClick: showChoices }, 'Try again'));
  }

  function showInterrupted(settings) {
    sounds.play('problem');
    show(heading('Your phone stopped the video'), eyepatch(),
      el('p', {}, 'This happens when Tassel leaves the screen or the phone is locked while it works. Your edit is safe.'),
      el('p', { className: 'hint' }, staysAwake() ? 'Stay in Tassel this time. The screen stays on by itself.' : 'Stay in Tassel this time, and tap the screen now and then so it does not go dark.'),
      el('button', { type: 'button', className: 'main-button', onClick: () => start(settings) }, 'Make it again'));
  }

  async function agreeToGaps() {
    const missing = media.missingFrom(project);
    return !missing.length || askBeforeLosing({
      title: 'Some files are missing', keep: 'Go back', lose: 'Export with gaps',
      detail: `These would be black or silent in your video: ${missing.join(', ')}. Add them again to fix it.`,
    });
  }

  async function start(settings) {
    if (!(await agreeToGaps())) return;
    const figure = el('p', { className: 'save-figure' }, '0%');
    const thread = el('div', { className: 'thread', role: 'progressbar', 'aria-label': 'Making your video', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 },
      el('div', { className: 'thread-fill' }), tassel('thread-tassel'));
    show(heading('Making your video'), figure, thread, el('p', { className: 'hint' }, staysAwake() ? 'Your screen will stay on. Stay in Tassel, and do not lock your phone, until it finishes.' : 'Stay in Tassel, and tap the screen now and then so it does not go dark, until it finishes.'));
    dialog.dataset.working = 'yes';
    poster = player.snapshot(POSTER_HEIGHT);
    player.rest(true);
    const attempt = new AbortController();
    stopper.signal.addEventListener('abort', () => attempt.abort(), { once: true });
    const watch = createExportWatch();
    try {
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
      if (watch.left) { console.warn(error); showInterrupted(settings); } else showProblem(error);
    } finally {
      watch.stop();
      delete dialog.dataset.working;
      player.rest(false);
    }
  }

  function showChoices() {
    const choices = createExportChoices({ aspect: project.aspect, seconds: projectDuration(project), preferences, canMake: canMakeVideo, onStart: start });
    show(heading('Export video'), ...choices.nodes);
  }

  showChoices();
  document.body.append(dialog);
  dialog.showModal();
}
