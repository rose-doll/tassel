import { APP } from '../config/appConfig.js';
import { SOUND } from '../config/soundSettings.js';
import { newId } from '../core/projectModel.js';
import { detectBeats, loudnessPeaks } from '../core/beatDetection.js';
import { extractAudio, soundLength } from './audioExtraction.js';
import { isCutShort } from './fileCompleteness.js';
import { plainStrip, stripFromFootage, stripFromPlayer } from './filmStrip.js';
import { ImportProblem } from './importProblem.js';
import { statedMp3Seconds } from './mp3Length.js';
import { pictureFile } from './pictureFile.js';
import { canBeSaved } from './savingCheck.js';
import { decodeSound, endsEarly } from './soundDecoding.js';

const LOAD_LIMIT_MS = 90000;
const HAS_PICTURE = 2;
const PICTURE_PATIENCE_MS = 400;

const waitFor = (target, event, limit = LOAD_LIMIT_MS) => new Promise((resolve, reject) => {
  const finish = (run) => {
    clearTimeout(timer);
    target.removeEventListener(event, onDone);
    target.removeEventListener('error', onError);
    run();
  };
  const onDone = () => finish(resolve);
  const onError = () => finish(() => reject(new Error('This file could not be opened')));
  const timer = setTimeout(onError, limit);
  target.addEventListener(event, onDone);
  target.addEventListener('error', onError);
  if (target.error) onError();
});

const SOLID = 250;
const hasSeeThroughParts = (canvas) =>
  canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((value, i) => i % 4 === 3 && value < SOLID);

async function importImage(file, { asPage }) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const shrink = Math.min(1, (asPage ? APP.maxPageSide : APP.maxImageSide) / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * shrink);
    canvas.height = Math.round(image.naturalHeight * shrink);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await pictureFile(canvas, file.name, /jpe?g|hei[cf]/i.test(file.type) ? 'image/jpeg' : 'image/png', 0.92);
    const details = { kind: 'image', width: canvas.width, height: canvas.height, duration: APP.defaultStillSeconds, madeAt: file.lastModified };
    const small = document.createElement('canvas');
    small.height = APP.thumbHeight;
    small.width = Math.max(1, Math.round((canvas.width / canvas.height) * small.height));
    small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);
    details.seeThrough = hasSeeThroughParts(small);
    return { details, blob, strip: { url: small.toDataURL('image/png'), count: 1 } };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function hasPictures(video) {
  if (video.readyState < HAS_PICTURE) await waitFor(video, 'loadeddata', PICTURE_PATIENCE_MS).catch(() => {});
  return video.readyState >= HAS_PICTURE;
}

async function stripOf(video, file) {
  const seekTo = async (t) => {
    const seeked = waitFor(video, 'seeked');
    video.currentTime = t;
    await seeked;
  };
  const strip = await hasPictures(video) ? await stripFromPlayer(video, seekTo) : null;
  const details = { width: video.videoWidth, height: video.videoHeight, duration: video.duration };
  return strip ?? stripFromFootage(file, details).catch((error) => {
    console.warn('The small pictures of a clip could not be made', error);
    return plainStrip(details);
  });
}

async function importVideo(file) {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  try {
    Object.assign(video, { muted: true, playsInline: true, preload: 'auto' });
    const ready = waitFor(video, 'loadedmetadata');
    video.src = url;
    video.load();
    await ready;
    if (!Number.isFinite(video.duration) || !video.videoWidth) throw new Error('This video could not be read');
    if (!(await canBeSaved(file, { width: video.videoWidth, height: video.videoHeight }))) {
      throw new ImportProblem(`"${file.name}" was not added. It plays on this device but cannot be exported. Record the screen while it plays, or save it again as an MP4 in another app, then add that.`);
    }
    const strip = await stripOf(video, file);
    const { blob: audioBlob, unreadable } = await extractAudio(file);
    if (video.error) throw new Error('This file could not be opened');
    const details = {
      kind: 'video', width: video.videoWidth, height: video.videoHeight,
      duration: video.duration, hasAudio: Boolean(audioBlob), soundUnreadable: unreadable,
    };
    return { details, blob: file, strip, audioBlob };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function outlineOf(audioBlob) {
  const buffer = await decodeSound(audioBlob);
  return loudnessPeaks(buffer.getChannelData(0), buffer.sampleRate, APP.peaksPerSecond);
}

export async function beatsOf(audioBlob) {
  const buffer = await decodeSound(audioBlob);
  return detectBeats(buffer.getChannelData(0), buffer.sampleRate);
}

async function importSound(file) {
  const audioBlob = file.type.startsWith('video/') ? (await extractAudio(file)).blob : file;
  if (!audioBlob) throw new ImportProblem(`"${file.name}" has no sound in it.`);
  const fullSeconds = await soundLength(audioBlob);
  if (fullSeconds > SOUND.longestSongSeconds) {
    throw new ImportProblem(`Songs can be up to ${SOUND.longestSongSeconds / 60} minutes long.`);
  }
  const buffer = await decodeSound(audioBlob);
  const samples = buffer.getChannelData(0);
  const wantedSeconds = Math.max(fullSeconds, await statedMp3Seconds(audioBlob));
  const details = {
    kind: 'audio', duration: buffer.duration, hasAudio: true, soundIsPartial: endsEarly(buffer.duration, wantedSeconds),
    beats: detectBeats(samples, buffer.sampleRate),
    peaks: loudnessPeaks(samples, buffer.sampleRate, APP.peaksPerSecond),
  };
  return { details, blob: audioBlob, audioBlob };
}

const looksLikeImage = (file) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|hei[cf])$/i.test(file.name);

const looksLikeSound = (file) => file.type.startsWith('audio/') || /\.(mp3|m4a|wav|aac|flac|ogg)$/i.test(file.name);

function checkPlace(file, asSound) {
  if (!file.size) throw new ImportProblem(`"${file.name}" is empty.`);
  if (asSound && looksLikeImage(file)) throw new ImportProblem(`"${file.name}" is a picture. Add it with Add clips or Overlay.`);
  if (!asSound && looksLikeSound(file)) throw new ImportProblem(`"${file.name}" is a sound. Add it with Song.`);
}

export async function importMedia(file, { asSound = false, asPage = false } = {}) {
  checkPlace(file, asSound);
  if (asPage && !looksLikeImage(file)) throw new ImportProblem(`"${file.name}" is not a picture. Add it with Add clips or Overlay.`);
  if (!looksLikeImage(file) && await isCutShort(file)) {
    throw new ImportProblem(`"${file.name}" is incomplete, so it was not added. Download or save it again, then add that.`);
  }
  const read = asSound ? importSound : looksLikeImage(file) ? importImage : importVideo;
  const { details, ...heavy } = await read(file, { asPage });
  const id = newId();
  return { details: { id, name: file.name.replace(/\.[^.]+$/, ''), ...details }, record: { id, ...heavy } };
}
