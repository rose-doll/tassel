const WAKE_LIMIT_MS = 1500;
let context = null;

const behaveAs = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };

export function audioContext() {
  if (!context) {
    behaveAs('ambient');
    context = new AudioContext({ latencyHint: 'interactive' });
  }
  return context;
}

export async function unlockAudio() {
  const active = audioContext();
  behaveAs('playback');
  if (active.state === 'running') return active;
  await Promise.race([active.resume(), new Promise((resolve) => { setTimeout(resolve, WAKE_LIMIT_MS); })]);
  if (active.state === 'running') return active;
  context = null;
  active.close().catch(() => {});
  throw new Error('The sound output did not wake up');
}

export const relaxAudio = () => behaveAs('ambient');
