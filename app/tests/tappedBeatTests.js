import { followSong, useTappedBeat } from '../src/core/beatEdits.js';
import { createCard, createProject } from '../src/core/projectModel.js';
import { snapCutsToBeats } from '../src/core/projectEdits.js';
import { upgradeProject } from '../src/core/projectUpgrade.js';
import { createTappedBeat, steadyGap, tempoOf, timesOfTappedBeat } from '../src/core/tappedBeat.js';
import { beatTimes } from '../src/core/timelineMath.js';
import { near, same, test, report } from './testRunner.js';

const WOBBLE = [0, 0.02, -0.025, 0.012, -0.018, 0.024, -0.006, 0.015, -0.02, 0.008, 0.019, -0.012, 0.004, -0.022, 0.017, -0.003];
const taps = (tempo, count, skip = []) => Array.from({ length: count }, (_, i) => 5 + (i * 60) / tempo + WOBBLE[i % WOBBLE.length]).filter((_, i) => !skip.includes(i));
const cards = (count, seconds) => Array.from({ length: count }, () => ({ ...createCard({ pattern: 'plain', colours: ['#000000'] }), duration: seconds }));

test('uneven taps still find the tempo of the song', () => {
  same([90, 100, 128, 140, 174].map((tempo) => Math.round(tempoOf(createTappedBeat(taps(tempo, 24))))), [90, 100, 128, 140, 174]);
});
test('a missed tap does not change the tempo', () => {
  near(steadyGap(createTappedBeat(taps(120, 20, [4, 11])).taps), 0.5);
});
test('the first tap is the start, and the beat reaches the end of the edit', () => {
  const times = timesOfTappedBeat(createTappedBeat(taps(120, 16)), 30);
  same([times[0], times.length, times.at(-1).toFixed(3)], [0, 61, '30.000']);
  if (times.some((t, i) => i && Math.abs(t - times[i - 1] - 0.5) > 0.001)) throw new Error('the beat is uneven');
});
test('beats can be moved, halved, doubled and left as tapped', () => {
  const beat = createTappedBeat([0, 0.5, 1, 1.5, 2]);
  same(timesOfTappedBeat({ ...beat, shift: 0.1 }, 1).map((t) => t.toFixed(1)), ['0.1', '0.6', '1.1', '1.6', '2.1'].slice(0, 5));
  same(timesOfTappedBeat({ ...beat, pace: 0.5 }, 2), [0, 1, 2]);
  same(timesOfTappedBeat({ ...beat, pace: 2 }, 2).length, 9);
  same(timesOfTappedBeat({ ...createTappedBeat([0, 0.4, 1]), even: false }, 9), [0, 0.4, 1]);
});
test('tapped beats take over from the beats of a song', () => {
  const project = { ...createProject('x', '9:16'), songs: [{ followed: true }] };
  same([useTappedBeat(project, createTappedBeat([0, 1])).songs[0].followed, useTappedBeat(project, null).songs[0].followed], [false, true]);
});
test('removing tapped beats brings back only the songs that were followed', () => {
  const project = { ...createProject('x', '9:16'), songs: [{ id: 'a', followed: true }, { id: 'b', followed: false }] };
  const followed = ({ songs }) => songs.map((song) => song.followed);
  const once = useTappedBeat(project, createTappedBeat([0, 1]));
  const twice = useTappedBeat(once, createTappedBeat([0, 0.5]));
  same([followed(once), followed(twice), followed(useTappedBeat(twice, null))], [[false, false], [false, false], [true, false]]);
  const chosen = followSong(once, 'b', true);
  same([chosen.tappedBeat, followed(chosen)], [null, [true, true]]);
});
test('taps that land together count once, and odd taps never break the beat', () => {
  same(Math.round(tempoOf(createTappedBeat([...taps(120, 12), 6.03].sort((a, b) => a - b)))), 120);
  same([createTappedBeat([1, 1, 1]), createTappedBeat([1, 1.005])], [null, null]);
  const slow = createTappedBeat([0, 500]);
  same([Number.isFinite(tempoOf(slow)), timesOfTappedBeat(slow, 60).every(Number.isFinite)], [true, true]);
});
test('one tap makes no beat', () => same([createTappedBeat([3]), timesOfTappedBeat(null, 9)], [null, []]));
test('tapped beats work like the beats of a song', () => {
  const project = { ...createProject('x', '9:16'), clips: cards(3, 1.1), tappedBeat: createTappedBeat([0, 0.5, 1, 1.5, 2]) };
  same(beatTimes(project).slice(0, 3), [0, 0.5, 1]);
  same(snapCutsToBeats(project).clips.slice(0, 2).map(({ duration }) => Math.round(duration * 10) / 10), [1, 1]);
});
test('older edits open with no tapped beat', () => {
  const { tappedBeat, ...old } = createProject('x', '9:16');
  same([tappedBeat, upgradeProject({ ...old, version: 4 }).project.tappedBeat], [null, null]);
});

report();
