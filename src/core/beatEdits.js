const SAME_BEAT = 0.09;
const byTime = (a, b) => a - b;

export const inSong = (song, t) => song.trimStart + (t - song.start) * song.speed;

const beatsOf = (project, song) => project.media[song.mediaId]?.beats ?? [];
const withBeats = (project, song, beats) => ({
  ...project, media: { ...project.media, [song.mediaId]: { ...project.media[song.mediaId], beats: [...beats].sort(byTime) } },
});

const isAt = (song, t) => (beat) => Math.abs(beat - inSong(song, t)) <= SAME_BEAT * song.speed;
export const hasBeatAt = (project, song, t) => beatsOf(project, song).some(isAt(song, t));

export function toggleBeat(project, song, t) {
  const beats = beatsOf(project, song);
  const there = isAt(song, t);
  return withBeats(project, song, beats.some(there) ? beats.filter((beat) => !there(beat)) : [...beats, inSong(song, t)]);
}

export function tapBeats(project, song, taps) {
  if (taps.length < 2) return project;
  const times = taps.map((t) => inSong(song, t));
  const [from, to] = [Math.min(...times) - SAME_BEAT, Math.max(...times) + SAME_BEAT];
  return withBeats(project, song, [...beatsOf(project, song).filter((beat) => beat < from || beat > to), ...times.filter((t) => t >= 0)]);
}

export const everyOtherBeat = (project, song) => withBeats(project, song, beatsOf(project, song).filter((_, i) => i % 2 === 0));

export function twiceTheBeats(project, song) {
  const beats = beatsOf(project, song);
  return withBeats(project, song, beats.flatMap((beat, i) => (i + 1 < beats.length ? [beat, (beat + beats[i + 1]) / 2] : [beat])));
}

export const setBeats = withBeats;

const followedAgain = ({ tappedBeat, songs }) => songs.map((song) => (tappedBeat?.quietSongs?.includes(song.id) ? { ...song, followed: true } : song));

export function useTappedBeat(project, tappedBeat) {
  const songs = followedAgain(project);
  if (!tappedBeat) return { ...project, tappedBeat, songs };
  const quietSongs = songs.filter(({ followed }) => followed).map(({ id }) => id);
  return { ...project, tappedBeat: { ...tappedBeat, quietSongs }, songs: songs.map((song) => ({ ...song, followed: false })) };
}

export function followSong(project, id, followed) {
  const { songs, ...rest } = followed ? useTappedBeat(project, null) : project;
  return { ...rest, songs: songs.map((song) => (song.id === id ? { ...song, followed } : song)) };
}
