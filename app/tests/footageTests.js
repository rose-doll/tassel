import { footageWindow, freezeAt, isBackwards, playBackwards, playForwards, replaceMedia } from '../src/core/footageEdits.js';
import { createClip, createProject } from '../src/core/projectModel.js';
import { layoutClips, projectDuration, sceneAt, sourceTimeAt } from '../src/core/timelineMath.js';
import { soundWindows } from '../src/core/soundPlan.js';
import { isBlankStrip, plainStrip, stripFromFootage } from '../src/media/filmStrip.js';
import { createVideoWaker } from '../src/media/videoWaking.js';
import { grabFrame } from '../src/media/frameGrab.js';
import { reverseVideo } from '../src/media/videoReverser.js';
import { soundExcerpt } from '../src/media/soundExcerpt.js';
import { decodeSound } from '../src/media/soundDecoding.js';
import { createVideoElementPool } from '../src/playback/videoElementPool.js';
import { near, same, test, report } from './testRunner.js';

const video = (id, duration) => ({ id, kind: 'video', width: 100, height: 100, duration, name: id });
const still = { id: 'still', kind: 'image', width: 100, height: 100, duration: 3, name: 'still' };
const withClip = (extra = {}) => { const clip = { ...createClip(video('v', 10)), ...extra }; return { ...createProject('x', '9:16'), clips: [clip, createClip(video('w', 4))], media: { v: video('v', 10), w: video('w', 4) } }; };

test('replacing keeps the look and length', () => {
  const project = withClip({ duration: 3, trimStart: 2, blend: 'screen' });
  const [clip] = replaceMedia(project, project.clips[0].id, video('n', 8)).clips;
  same([clip.mediaId, clip.duration, clip.trimStart, clip.blend], ['n', 3, 0, 'screen']);
  same(replaceMedia(project, project.clips[0].id, video('n', 1)).clips[0].duration, 1);
  same(replaceMedia(project, project.clips[0].id, still).clips[0].kind, 'image');
});
test('freezing holds a moment and carries on from it', () => {
  const project = withClip();
  const { project: frozen, stillId } = freezeAt(project, project.clips[0].id, 4, still, 1);
  same(frozen.clips.map(({ kind }) => kind), ['video', 'image', 'video', 'video']);
  same(frozen.clips[1].id, stillId);
  near(projectDuration(frozen), 15);
  const after = sceneAt(frozen, 5.5).from;
  near(sourceTimeAt(after.item, after.localT, 10), 4.5);
});
test('freezing at the very start or end keeps the clip whole', () => {
  const project = withClip();
  same(freezeAt(project, project.clips[0].id, 0, still, 1).project.clips.map(({ kind }) => kind), ['image', 'video', 'video']);
  same(freezeAt(project, project.clips[0].id, 9.99, still, 1).project.clips.map(({ kind }) => kind), ['video', 'image', 'video']);
  same(layoutClips(freezeAt(project, project.clips[0].id, 0, still, 1).project)[1].start, 1);
});
test('playing forwards again returns to the same footage', () => {
  const project = withClip({ trimStart: 2, duration: 5, ramp: [[0, 1], [0.3, 3], [1, 1]] });
  const [clip] = project.clips;
  const back = playBackwards(project, clip.id, { ...video('r', 5), madeFrom: 'v', window: footageWindow(clip) });
  same([isBackwards(back, back.clips[0]), back.clips[0].trimStart], [true, 0]);
  const again = playForwards(back, clip.id).clips[0];
  same([again.mediaId, again.trimStart], ['v', 2]);
  again.ramp.flat().forEach((n, i) => near(n, clip.ramp.flat()[i]));
});

test('a replaced clip never plays its old footage', async () => {
  const files = await Promise.all(['a', 'b'].map((name) => fetch(`./tests/media/${name}.mp4`)));
  if (!files.every(({ ok }) => ok)) return;
  const urls = Object.fromEntries(await Promise.all(files.map(async (file, i) => ['vn'[i], URL.createObjectURL(await file.blob())])));
  const pool = createVideoElementPool({ urlOf: (id) => urls[id] }, () => {}, () => {});
  const widthOf = async (project) => {
    for (let i = 0; i < 100; i += 1) {
      pool.sync(project, 0.5, false);
      const frame = pool.frameOf(project.clips[0]);
      if (frame) return frame.width;
      await new Promise((resolve) => { setTimeout(resolve, 50); });
    }
    return 0;
  };
  const project = withClip();
  const widths = [await widthOf(project), await widthOf(replaceMedia(project, project.clips[0].id, video('n', 5)))];
  pool.destroy();
  Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  same(widths, [1280, 720]);
});
test('small pictures can be made without a player, and black ones are noticed', async () => {
  const answer = await fetch('./tests/media/a.mp4');
  if (!answer.ok) return;
  const details = { width: 1280, height: 720, duration: 3 };
  const strip = await stripFromFootage(await answer.blob(), details);
  same([strip.count, await isBlankStrip(strip), await isBlankStrip(plainStrip(details))], [3, false, true]);
});
test('a video is played once to get its picture, and a refusal is not waited on', async () => {
  const pretend = (play) => Object.assign(new EventTarget(), { paused: true, play });
  let settled = 0;
  let plays = 0;
  const willing = pretend(async () => { plays += 1; });
  const waker = createVideoWaker(willing, () => { settled += 1; });
  willing.dispatchEvent(new Event('loadedmetadata'));
  same(waker.waking, true);
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  same([waker.waking, plays, settled], [false, 1, 1]);
  willing.dispatchEvent(new Event('loadedmetadata'));
  waker.cancel();
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  same([waker.waking, settled], [false, 1]);
  waker.destroy();
  willing.dispatchEvent(new Event('loadedmetadata'));
  same(plays, 2);
  const refusing = pretend(() => Promise.reject(new DOMException('no', 'AbortError')));
  const other = createVideoWaker(refusing);
  refusing.dispatchEvent(new Event('loadedmetadata'));
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  same(other.waking, false);
  other.destroy();
});
test('a preview that falls behind near the end never jumps past the end', async () => {
  const answer = await fetch('./tests/media/a.mp4');
  if (!answer.ok) return;
  const url = URL.createObjectURL(await answer.blob());
  const pool = createVideoElementPool({ urlOf: () => url }, () => {}, () => {});
  const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
  const player = [...document.querySelectorAll('.video-shelf')].at(-1);
  const seconds = 5;
  const base = withClip();
  const project = { ...base, clips: [{ ...base.clips[0], duration: seconds }], media: { v: video('v', seconds) } };
  for (let i = 0; i < 100 && !pool.frameOf(project.clips[0]); i += 1) { pool.sync(project, 0, false); await pause(30); }
  const shown = player.querySelector('video');
  const { get, set } = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
  const jumps = [];
  Object.defineProperty(shown, 'currentTime', { get() { return get.call(this); }, set(t) { jumps.push(t); set.call(this, t); } });
  for (const t of [3, 4.9]) { pool.sync(project, t, true); await pause(800); pool.sync(project, 1, true); await pause(800); }
  pool.destroy();
  URL.revokeObjectURL(url);
  same([jumps.length > 1, jumps.filter((t) => t > seconds - 0.04)], [true, []]);
});
test('at the end of an edit the first video is already waiting for a replay', async () => {
  const answer = await fetch('./tests/media/a.mp4');
  if (!answer.ok) return;
  const url = URL.createObjectURL(await answer.blob());
  const pool = createVideoElementPool({ urlOf: () => url }, () => {}, () => {});
  const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
  const base = withClip();
  const project = { ...base, clips: ['first', 'last'].map((id) => ({ ...base.clips[0], id, duration: 4 })), media: { v: video('v', 5) } };
  pool.sync(project, 7.9, false);
  const without = pool.frameOf(project.clips[0]);
  for (let i = 0; i < 100 && !pool.frameOf(project.clips[0]); i += 1) { pool.sync(project, 7.9, false, 0); await pause(30); }
  const ready = Boolean(pool.frameOf(project.clips[0]));
  pool.sync(project, 0, true);
  const atReplay = pool.waiting;
  pool.sync(project, 4, true);
  pool.destroy();
  URL.revokeObjectURL(url);
  same([without, ready, atReplay], [null, true, false]);
});
test('far apart parts of one long file are asked for separately', () => {
  const part = (trimStart) => ({ ...withClip().clips[0], id: `c${trimStart}`, trimStart, duration: 1.5 });
  const project = { ...withClip(), clips: [part(145), part(2), part(9), part(3)], media: { v: { ...video('v', 200), hasAudio: true } } };
  same(soundWindows(project).get('v'), [{ from: 2, to: 10.5 }, { from: 145, to: 146.5 }]);
});
test('part of a long sound lines up with the whole', async () => {
  const answer = await fetch('./tests/media/a.mp4');
  if (!answer.ok) return;
  const blob = await answer.blob();
  const part = await soundExcerpt(blob, 2, 3);
  const [whole, piece] = await Promise.all([decodeSound(blob), decodeSound(part.blob)]);
  const at = (buffer, t) => buffer.getChannelData(0).subarray(Math.round(t * buffer.sampleRate), Math.round(t * buffer.sampleRate) + 9600);
  const [real, ours] = [at(whole, 2.4), at(piece, 2.4 - part.startsAt)];
  const energy = real.reduce((sum, v) => sum + v * v, 0);
  const off = real.reduce((sum, v, i) => sum + (v - ours[i]) ** 2, 0);
  if (!(energy > 0 && off < energy * 0.02)) throw new Error(`differs by ${(off / energy).toFixed(3)}`);
});

const SAMPLE = './tests/media/a.mp4';
const small = (canvas) => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 36 }); const x = c.getContext('2d'); x.drawImage(canvas, 0, 0, 64, 36); return x.getImageData(0, 0, 64, 36).data; };
const apart = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;
test('a video with colour labels missing is saved in the colours she sees', async () => {
  const answer = await fetch('./tests/media/partlyLabelled.mp4');
  if (!answer.ok) return;
  const blob = await answer.blob();
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, src: URL.createObjectURL(blob) });
  await new Promise((resolve) => { video.addEventListener('seeked', resolve, { once: true }); video.addEventListener('loadeddata', () => { video.currentTime = 0.5; }, { once: true }); });
  const seen = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
  seen.getContext('2d').drawImage(video, 0, 0);
  URL.revokeObjectURL(video.src);
  const off = apart(small(seen), small(await grabFrame(blob, 0.5)));
  if (off > 1) throw new Error(`colours are ${off.toFixed(1)} apart`);
});
test('a backwards copy shows the same pictures in the other order', async () => {
  const answer = await fetch(SAMPLE);
  if (!answer.ok) return;
  const blob = await answer.blob();
  const [from, to] = [1.5, 3];
  const reversed = await reverseVideo(blob, { from, to });
  for (const t of [0.05, 0.75, 1.42]) {
    const [backwards, forwards, elsewhere] = await Promise.all([grabFrame(reversed, t), grabFrame(blob, to - t - 0.001), grabFrame(blob, from + t)]);
    const [right, wrong] = [apart(small(backwards), small(forwards)), apart(small(backwards), small(elsewhere))];
    if (right > 4 || (t !== 0.75 && right > wrong / 2)) throw new Error(`at ${t}: ${right.toFixed(1)} from the right picture, ${wrong.toFixed(1)} from the wrong one`);
  }
});
report();
