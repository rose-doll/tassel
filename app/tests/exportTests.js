import { createCard, createClip, createEffect, createProject, createSong } from '../src/core/projectModel.js';
import { createTurns } from '../src/export/exportTurn.js';
import { checkFinished } from '../src/export/finishedCheck.js';
import { exportVideo } from '../src/export/videoExporter.js';
import { isCutShort } from '../src/media/fileCompleteness.js';
import { statedMp3Seconds } from '../src/media/mp3Length.js';
import { importMedia } from '../src/media/mediaImport.js';
import { createMediaLibrary } from '../src/media/mediaLibrary.js';
import { pictureFile } from '../src/media/pictureFile.js';
import { canBeSaved } from '../src/media/savingCheck.js';
import { createPlayer } from '../src/playback/player.js';
import { fontReady, fontTrouble, loadFont } from '../src/render/fontLoading.js';
import { cardPicture } from '../src/render/paintedCards.js';
import { createProjectStore } from '../src/state/projectStore.js';
import { projectDatabase } from '../src/storage/projectDatabase.js';
import { same, test, report } from './testRunner.js';

const CARD = { style: 'dots', colour: '#17100e', second: '#c8323c' };
const SETTINGS = { width: 320, height: 180, fps: 10, bitrate: 500_000 };
const MEDIA_BOX_START = 'mdat';
const wait = (ms, value) => new Promise((resolve) => { setTimeout(resolve, ms, value); });
const reasonOf = (work) => work.then(() => 'finished', (error) => error.message);
const quiet = { loadSounds: async () => new Map(), picturesReady: async () => {}, pictureOf: () => null, blobOf: () => null, stripOf: () => null, subscribe: () => () => {} };
const cardProject = () => ({ ...createProject('export test', '16:9'), clips: [{ ...createCard(CARD), duration: 0.3 }] });

let lastExport = Promise.resolve();
const testExport = (name, run) => test(name, () => {
  lastExport = lastExport.then(run, run);
  return lastExport;
});

async function sampleVideo() {
  const answer = await fetch('./tests/media/a.mp4');
  return answer.ok ? answer.blob() : null;
}

async function damaged(blob, share = 0) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const text = new TextDecoder('latin1').decode(bytes);
  const [from, moov] = [text.indexOf(MEDIA_BOX_START) + 4, text.indexOf('moov') - 4];
  const until = moov > from ? moov : bytes.length;
  bytes.fill(255, from + Math.floor((until - from) * share), until);
  return new Blob([bytes], { type: 'video/mp4' });
}

test('exports take turns, and one that never lets go blocks the next with a message', async () => {
  const seen = [];
  const inTurn = createTurns();
  const first = inTurn(async () => { seen.push('a in'); await wait(30); seen.push('a out'); });
  const second = inTurn(async () => { seen.push('b in'); throw new Error('b failed'); });
  same([await reasonOf(first), await reasonOf(second), seen], ['finished', 'b failed', ['a in', 'a out', 'b in']]);
  const hurried = createTurns(20);
  let release;
  const stuck = hurried(() => new Promise((resolve) => { release = resolve; }));
  const blocked = await reasonOf(hurried(async () => {}));
  release();
  await stuck;
  same([/has not stopped yet/.test(blocked), await reasonOf(hurried(async () => {}))], [true, 'finished']);
});
testExport('an export stuck in the middle of a step lets go at once, and the next one works', async () => {
  const still = { id: 'still', kind: 'image', width: 10, height: 10, duration: 1, name: 'still' };
  const project = { ...cardProject(), clips: [{ ...createClip(still), duration: 0.3 }], media: { still } };
  const stop = new AbortController();
  let reached;
  const atPicture = new Promise((resolve) => { reached = resolve; });
  const stuck = exportVideo({ project, media: { ...quiet, picturesReady: () => { reached(); return new Promise(() => {}); } }, settings: SETTINGS, signal: stop.signal });
  await atPicture;
  stop.abort(new Error('stopped by the test'));
  same(await Promise.race([reasonOf(stuck), wait(2000, 'still held')]), 'stopped by the test');
  const steps = [];
  const blob = await exportVideo({ project: cardProject(), media: quiet, settings: SETTINGS, onProgress: (done) => steps.push(Math.round(done * 3)) });
  same([steps, blob.type, blob.size > 500], [[0, 1, 2, 3], 'video/mp4', true]);
});
test('a video is only refused when a picture really cannot be decoded', async () => {
  const good = await sampleVideo();
  if (!good) return;
  const size = { width: 1280, height: 720 };
  const bad = await damaged(good);
  same([await canBeSaved(good, size), await canBeSaved(bad, size), await canBeSaved(bad, size, 0)], [true, false, true]);
  const { details } = await importMedia(new File([good], 'Beach.mp4', { type: 'video/mp4' }));
  same([details.name, details.width], ['Beach', 1280]);
});
testExport('an export names the clip that cannot be read', async () => {
  const good = await sampleVideo();
  if (!good) return;
  const bad = await damaged(good);
  const details = { id: 'beach', kind: 'video', width: 1280, height: 720, duration: 5, name: 'Beach' };
  const project = { ...cardProject(), clips: [createClip(details)], media: { beach: details } };
  const reason = await reasonOf(exportVideo({ project, media: { ...quiet, blobOf: () => bad }, settings: SETTINGS }));
  same(String(reason).slice(0, 44), 'This device cannot read "Beach" for saving. ');
  same(await reasonOf(exportVideo({ project, media: quiet, settings: SETTINGS })), 'finished');
});
testExport('an export stops at a clip that can only be read part way', async () => {
  const good = await sampleVideo();
  if (!good) return;
  const { details } = await importMedia(new File([good], 'Beach.mp4', { type: 'video/mp4' }));
  const project = { ...cardProject(), clips: [createClip(details)], media: { [details.id]: details } };
  const reasonFor = (blob) => reasonOf(exportVideo({ project, media: { ...quiet, blobOf: () => blob }, settings: SETTINGS }));
  same([await reasonFor(good), /^This device cannot read "Beach" for saving\./.test(await reasonFor(await damaged(good, 0.4)))], ['finished', true]);
});
testExport('an export names the picture that cannot be read, and still allows a missing one', async () => {
  const still = { id: 'still', kind: 'image', width: 10, height: 10, duration: 1, name: 'Cat' };
  const project = { ...cardProject(), clips: [{ ...createClip(still), duration: 0.3 }], media: { still } };
  const reasonFor = (blob) => reasonOf(exportVideo({ project, media: { ...quiet, blobOf: () => blob }, settings: SETTINGS }));
  same([/^This device cannot read "Cat" for saving\./.test(await reasonFor(new Blob(['not a picture']))), await reasonFor(null)], [true, 'finished']);
});
testExport('a finished video that lost part of its picture or sound is not offered', async () => {
  const blob = await exportVideo({ project: cardProject(), media: quiet, settings: SETTINGS });
  const whole = { frameCount: 3, fps: SETTINGS.fps, soundSeconds: 0 };
  const reasons = [];
  for (const [file, wanted] of [[blob, whole], [blob, { ...whole, frameCount: 30 }], [blob, { ...whole, soundSeconds: 3 }], [new Blob(['broken']), whole]]) reasons.push(await reasonOf(checkFinished(file, wanted)));
  const refused = 'The finished video was not complete, so it was not kept. Export it again.';
  same(reasons, ['finished', refused, refused, refused]);
});
test('a song that cannot be read is named before exporting', async () => {
  const id = 'export-test-song';
  const noise = new Blob(['this is not a song']);
  const details = { id, kind: 'audio', duration: 3, hasAudio: true, name: 'Broken song' };
  const project = { ...cardProject(), songs: [createSong(details, 0)], media: { [id]: details } };
  await projectDatabase.saveProject(project);
  await projectDatabase.saveMedia({ id, blob: noise, audioBlob: noise });
  const media = createMediaLibrary();
  await media.open(project);
  const found = [media.missingFrom(project), await media.unreadableSoundsIn(project), await media.unreadableSoundsIn({ ...project, songs: [] })];
  media.destroy();
  await projectDatabase.deleteProject(project);
  same(found, [[], ['Broken song'], []]);
});
test('a file that lost its end is refused by name, and whole files are not', async () => {
  const good = await sampleVideo();
  if (!good) return;
  const box = (type, size, length = size) => { const bytes = new Uint8Array(length); new DataView(bytes.buffer).setUint32(0, size); bytes.set(new TextEncoder().encode(type), 4); return bytes; };
  const start = box('ftyp', 16);
  const files = [good, new Blob([start, box('mdat', 100)]), new Blob([start, box('mdat', 100, 60)]), new Blob([start, box('mdat', 0, 60)]), new Blob(['a song of another kind'])];
  same(await Promise.all(files.map(isCutShort)), [false, false, true, false, false]);
  const cut = new File([start, box('mdat', 100, 60)], 'Beach.mp4', { type: 'video/mp4' });
  same(await reasonOf(importMedia(cut)), '"Beach.mp4" is incomplete, so it was not added. Download or save it again, then add that.');
});
test('the length an MP3 says it has is read past its tag, and never guessed', async () => {
  const frame = (header, mark, at, frames) => {
    const bytes = new Uint8Array(200);
    bytes.set(header);
    bytes.set([...mark].map((letter) => letter.charCodeAt(0)), at);
    const view = new DataView(bytes.buffer);
    if (mark === 'VBRI') view.setUint32(at + 14, frames); else { view.setUint32(at + 4, 1); view.setUint32(at + 8, frames); }
    return bytes;
  };
  const stereo = [0xff, 0xfb, 0x90, 0x00];
  const mono = [0xff, 0xf3, 0x90, 0xc0];
  const tag = new Uint8Array([73, 68, 51, 4, 0, 0, 0, 0, 1, 2, ...Array(130).fill(0xff)]);
  const files = [[frame(stereo, 'Xing', 36, 1000)], [tag, frame(stereo, 'Info', 36, 1000)], [frame(mono, 'Info', 13, 1000)], [frame(stereo, 'VBRI', 36, 1000)], [frame(stereo, 'none', 36, 1000)], ['RIFF of another kind'], []];
  same((await Promise.all(files.map((parts) => statedMp3Seconds(new Blob(parts))))).map((seconds) => Math.round(seconds * 10)), [261, 261, 261, 261, 0, 0, 0]);
});
test('a song that can only be read part way is noticed when added and before exporting', async () => {
  const answer = await fetch('./tests/media/song.m4a');
  if (!answer.ok) return;
  const good = await answer.blob();
  const [whole, partial] = await Promise.all([good, await damaged(good, 0.4)].map((blob) => importMedia(new File([blob], 'Song.m4a', { type: 'audio/mp4' }), { asSound: true })));
  same([whole.details.soundIsPartial, partial.details.soundIsPartial], [false, true]);
  const details = { ...whole.details, id: 'partial-song' };
  const project = { ...cardProject(), songs: [createSong(details, 0)], media: { [details.id]: details } };
  const readings = [];
  for (const { record } of [whole, partial]) {
    await projectDatabase.saveProject(project);
    await projectDatabase.saveMedia({ ...record, id: details.id });
    const media = createMediaLibrary();
    await media.open(project);
    const heard = { ...project, clips: [{ ...project.clips[0], duration: details.duration }] };
    readings.push(await media.unreadableSoundsIn(heard));
    media.destroy();
    await projectDatabase.deleteProject(project);
  }
  same(readings, [[], ['Song']]);
});
test('a picture that cannot become a file is refused by name', async () => {
  const canvas = { toBlob: (done) => done(null) };
  const error = await pictureFile(canvas, 'Cat', 'image/png').catch((reason) => reason);
  same([error.name, error.message.startsWith('"Cat" could not be turned into a picture file.')], ['ImportProblem', true]);
});
test('every background colour is painted on one canvas', () => {
  const pixel = (canvas) => [...canvas.getContext('2d').getImageData(0, 0, 1, 1).data];
  const [red, green] = ['#ff0000', '#00ff00'].map((colour) => cardPicture({ ...CARD, style: 'plain', colour }, 16 / 9));
  const first = red.source;
  const shown = [pixel(first), pixel(green.source), pixel(red.source)];
  same([first === green.source, first.width, first.height, red.width, red.stamp === green.stamp], [true, 1920, 1080, 1920, false]);
  same(shown, [[255, 0, 0, 255], [0, 255, 0, 255], [255, 0, 0, 255]]);
});
test('a font that does not load is reported', async () => {
  const told = [];
  const off = fontTrouble.subscribe((id) => told.push(id));
  await Promise.all([loadFont('font-export-test', 'hello'), loadFont('font-export-test', 'hello'), loadFont('poster', 'hello')]);
  off();
  same([told.filter((id) => id !== 'dela'), fontReady('font-export-test', 'hello')], [['font-export-test'], true]);
});
test('a drawing error in the preview is reported and the player carries on', async () => {
  const good = cardProject();
  const store = createProjectStore(good);
  const problems = [];
  const player = createPlayer({ canvas: document.createElement('canvas'), store, media: quiet, onProblem: (kind) => problems.push(kind) });
  store.apply((project) => ({ ...project, clips: project.clips.map((clip) => ({ ...clip, effects: [null] })) }));
  for (let i = 0; i < 100 && !problems.length; i += 1) await wait(20);
  const broken = [problems.includes('drawing'), player.playing, player.snapshot(90)];
  store.apply((project) => ({ ...project, clips: project.clips.map((clip) => ({ ...clip, effects: [createEffect('glow', 0.5)] })) }));
  await wait(100);
  const count = problems.length;
  await wait(100);
  player.destroy();
  same([broken, problems.length === count], [[true, false, null], true]);
});
report();
