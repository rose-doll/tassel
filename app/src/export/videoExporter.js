import { AudioBufferSource, CanvasSource, Mp4OutputFormat, Output, StreamTarget, canEncodeAudio, canEncodeVideo } from 'mediabunny';
import { SOUND } from '../config/soundSettings.js';
import { pictureIdAt } from '../core/flipbook.js';
import { soundWindows } from '../core/soundPlan.js';
import { projectDuration, sceneAt, sceneEntries } from '../core/timelineMath.js';
import { createBlobCollector } from '../media/blobCollector.js';
import { preventClipping, scheduleSounds } from '../playback/audioMixer.js';
import { createPictureSources } from '../render/pictureSources.js';
import { loadProjectFonts } from '../render/fontLoading.js';
import { createSceneRenderer } from '../render/sceneRenderer.js';
import { readyTransitions } from '../render/transitionCollection.js';
import { createTextRaster } from '../render/textRaster.js';
import { checkFinished } from './finishedCheck.js';
import { ExportInterrupted } from './exportInterrupted.js';
import { createTurns } from './exportTurn.js';
import { createFrameDecoder } from './frameDecoder.js';

async function mixSound(project, media, duration) {
  const sounds = await media.loadSounds(soundWindows(project));
  if (![...sounds.values()].flat().some(({ buffer }) => buffer)) return null;
  const context = new OfflineAudioContext(SOUND.channels, Math.ceil(duration * SOUND.rate), SOUND.rate);
  scheduleSounds({ context, project, sounds, fromT: 0, untilT: duration, when: 0 });
  return preventClipping(await context.startRendering());
}

async function ensureSoundEncoder() {
  const settings = { numberOfChannels: SOUND.channels, sampleRate: SOUND.rate, bitrate: SOUND.bitrate };
  if (await canEncodeAudio('aac', settings)) return;
  const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
  registerAacEncoder();
}

export const canMakeVideo = ({ width, height, bitrate }) => canEncodeVideo('avc', { width, height, bitrate });

const inTurn = createTurns();

const failureOf = (work) => new Promise((_, reject) => { work.catch(reject); });

const untilAborted = (signal) => new Promise((_, reject) => {
  const stop = () => reject(signal.reason);
  if (signal.aborted) stop(); else signal.addEventListener('abort', stop, { once: true });
});

function closeEncoder(source) {
  const encoder = source._encoder?.encoder;
  if (encoder && encoder.state !== 'closed') encoder.close();
}

async function encoded(step) {
  try {
    return await step;
  } catch (cause) {
    throw cause instanceof DOMException ? new ExportInterrupted(cause.message, { cause }) : cause;
  }
}

async function writeVideo({ project, media, settings, onProgress = () => {}, signal, cleanUps }) {
  const { width, height, fps, bitrate } = settings;
  const duration = projectDuration(project);
  const frameCount = Math.max(1, Math.round(duration * fps));
  if (!(await canMakeVideo(settings))) {
    throw new Error('This device cannot save videos at this size. Updating your phone or tablet usually fixes it.');
  }
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  cleanUps.push(() => { canvas.width = 0; canvas.height = 0; });
  const renderer = createSceneRenderer(canvas, { preserveDrawingBuffer: true });
  cleanUps.push(renderer.destroy);
  const text = createTextRaster();
  cleanUps.push(text.clear);
  const decoder = createFrameDecoder({ project, media, frameCount, fps, longSide: Math.max(width, height) });
  cleanUps.push(decoder.destroy);
  const collector = createBlobCollector('video/mp4');
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(collector.writable, collector.options) });
  const sources = [];
  let finished = false;
  cleanUps.push(async () => {
    if (finished) return;
    const cancelled = output.cancel();
    sources.forEach(closeEncoder);
    await cancelled;
  });

  renderer.resize(width, height);
  await loadProjectFonts(project);
  await readyTransitions(project);
  signal.throwIfAborted();
  const mixing = mixSound(project, media, duration);
  cleanUps.push(() => mixing.catch(() => {}));
  const sound = await mixing;
  signal.throwIfAborted();
  const video = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: fps });
  sources.push(video);
  let audio = null;
  if (sound) {
    await ensureSoundEncoder();
    signal.throwIfAborted();
    audio = new AudioBufferSource({ codec: 'aac', bitrate: SOUND.bitrate });
    output.addAudioTrack(audio);
    sources.push(audio);
  }
  await output.start();
  signal.throwIfAborted();
  const soundWritten = encoded(audio?.add(sound).then(() => audio.close()));

  let ready = new Set();
  const readyPictures = async (t) => {
    const wanted = new Set(sceneEntries(sceneAt(project, t)).filter(({ item }) => item.kind === 'image').map(({ item, localT }) => pictureIdAt(item, localT)));
    await media.picturesReady([...wanted].filter((id) => !ready.has(id)));
    const unread = [...wanted].find((id) => media.blobOf(id) && !media.pictureOf(id));
    if (unread) throw new Error(`This device cannot read "${project.media[unread].name}" for saving. Replace that picture or take it out, then export again.`);
    ready = wanted;
  };
  const getSource = createPictureSources({ media, text, videoFrame: decoder.frameOf });
  async function writeFrames() {
    onProgress(0);
    for (let i = 0; i < frameCount; i += 1) {
      const t = i / fps;
      await Promise.all([decoder.advance(t), readyPictures(t)]);
      signal.throwIfAborted();
      renderer.render(project, t, getSource);
      if (renderer.lost) throw new ExportInterrupted('The phone paused the export. Keep Tassel open until it finishes.');
      await encoded(video.add(t, 1 / fps));
      signal.throwIfAborted();
      onProgress((i + 1) / frameCount);
    }
  }
  await Promise.race([writeFrames(), failureOf(soundWritten)]);
  await soundWritten;
  await encoded(output.finalize());
  finished = true;
  const blob = collector.result();
  await checkFinished(blob, { frameCount, fps, soundSeconds: sound?.duration });
  return blob;
}

async function runCleanUp(job) {
  try { await job(); } catch (error) { console.warn('Export clean-up', error); }
}

export function exportVideo({ signal = new AbortController().signal, ...job }) {
  return inTurn(async () => {
    const own = new AbortController();
    const cleanUps = [];
    try {
      return await Promise.race([untilAborted(signal), writeVideo({ ...job, signal: own.signal, cleanUps })]);
    } finally {
      own.abort();
      await Promise.all(cleanUps.reverse().map(runCleanUp));
    }
  });
}
