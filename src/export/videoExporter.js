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

export async function exportVideo({ project, media, settings, onProgress, signal }) {
  const { width, height, fps, bitrate } = settings;
  const duration = projectDuration(project);
  const frameCount = Math.max(1, Math.round(duration * fps));
  if (!(await canMakeVideo(settings))) {
    throw new Error('This device cannot save videos at this size. Updating your phone or tablet usually fixes it.');
  }
  const canvas = document.createElement('canvas');
  const renderer = createSceneRenderer(canvas, { preserveDrawingBuffer: true });
  const text = createTextRaster();
  const decoder = createFrameDecoder({ project, media, frameCount, fps, longSide: Math.max(width, height) });
  const collector = createBlobCollector('video/mp4');
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target: new StreamTarget(collector.writable, collector.options) });
  let finished = false;
  try {
    renderer.resize(width, height);
    await loadProjectFonts(project);
    await readyTransitions(project);
    const sound = await mixSound(project, media, duration);
    const video = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval: 2 });
    output.addVideoTrack(video, { frameRate: fps });
    let audio = null;
    if (sound) {
      await ensureSoundEncoder();
      audio = new AudioBufferSource({ codec: 'aac', bitrate: SOUND.bitrate });
      output.addAudioTrack(audio);
    }
    await output.start();
    const soundWritten = audio?.add(sound).then(() => audio.close());
    let ready = new Set();
    const readyPictures = async (t) => {
      const wanted = new Set(sceneEntries(sceneAt(project, t)).filter(({ item }) => item.kind === 'image').map(({ item, localT }) => pictureIdAt(item, localT)));
      await media.picturesReady([...wanted].filter((id) => !ready.has(id)));
      ready = wanted;
    };
    const getSource = createPictureSources({ media, text, videoFrame: decoder.frameOf });
    for (let i = 0; i < frameCount; i += 1) {
      signal?.throwIfAborted();
      const t = i / fps;
      await Promise.all([decoder.advance(t), readyPictures(t)]);
      renderer.render(project, t, getSource);
      if (renderer.lost) throw new Error('The phone paused the drawing. Keep Tassel open until it finishes.');
      await video.add(t, 1 / fps);
      onProgress?.((i + 1) / frameCount);
    }
    await soundWritten;
    await output.finalize();
    finished = true;
    return collector.result();
  } finally {
    if (!finished) await output.cancel().catch(() => {});
    await decoder.destroy();
    text.clear();
    renderer.destroy();
  }
}
