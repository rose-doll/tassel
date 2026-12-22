const HOP_SECONDS = 0.01;
const TEMPO = { low: 75, high: 180 };

const CLEAR_RISE = 0.08;

function onsetStrength(samples, sampleRate) {
  const hop = Math.round(sampleRate * HOP_SECONDS);
  const count = Math.floor(samples.length / hop);
  const energy = new Float32Array(count);
  const smoothing = 1 - Math.exp((-2 * Math.PI * 160) / sampleRate);
  let low = 0;
  for (let i = 0; i < count; i += 1) {
    let bass = 0;
    let full = 0;
    for (let j = i * hop; j < (i + 1) * hop; j += 1) {
      low += smoothing * (samples[j] - low);
      bass += low * low;
      full += samples[j] * samples[j];
    }
    energy[i] = Math.log(1 + (300 * (bass * 3 + full)) / hop);
  }
  const onset = new Float32Array(count);
  for (let i = 1; i < count; i += 1) onset[i] = Math.max(0, energy[i] - energy[i - 1]);
  return onset;
}

function bestPeriod(onset) {
  let best = { score: 0, lag: 0 };
  const shortest = Math.round(60 / TEMPO.high / HOP_SECONDS);
  const longest = Math.round(60 / TEMPO.low / HOP_SECONDS);
  const scoreAt = (lag) => {
    let sum = 0;
    for (let i = lag; i < onset.length; i += 1) sum += onset[i] * onset[i - lag];
    return sum / (onset.length - lag);
  };
  for (let lag = shortest; lag <= longest; lag += 1) {
    const comfort = Math.exp(-0.5 * (Math.log2((lag * HOP_SECONDS) / 0.5) / 0.7) ** 2);
    const score = (scoreAt(lag) + 0.5 * scoreAt(lag * 2)) * comfort;
    if (score > best.score) best = { score, lag };
  }
  return best.lag;
}

const strongestNear = (onset, centre, reach) => {
  let best = Math.round(centre);
  for (let i = Math.round(centre - reach); i <= centre + reach; i += 1) {
    if ((onset[i] ?? 0) > (onset[best] ?? 0)) best = i;
  }
  return best;
};

function isSteady(samples, sampleRate) {
  const hop = Math.round(sampleRate * HOP_SECONDS) * 4;
  const loudness = Array.from({ length: Math.floor(samples.length / hop) }, (_, i) => {
    let sum = 0;
    for (let j = i * hop; j < (i + 1) * hop; j += 1) sum += samples[j] * samples[j];
    return Math.sqrt(sum / hop);
  });
  const usual = loudness.reduce((sum, level) => sum + level, 0) / loudness.length;
  const rises = loudness.slice(2).map((level, i) => level - loudness[i + 1]).sort((a, b) => b - a);
  return rises[Math.floor(rises.length * 0.02)] < usual * CLEAR_RISE;
}

export function detectBeats(samples, sampleRate) {
  const onset = onsetStrength(samples, sampleRate);
  if (onset.length < 200 || isSteady(samples, sampleRate)) return [];
  const lag = bestPeriod(onset);
  if (!lag) return [];
  let phase = 0;
  let phaseScore = -1;
  for (let offset = 0; offset < lag; offset += 1) {
    let sum = 0;
    for (let i = offset; i < Math.min(onset.length, lag * 24); i += lag) sum += onset[i];
    if (sum > phaseScore) [phase, phaseScore] = [offset, sum];
  }
  const beats = [];
  for (let at = phase; at < onset.length;) {
    const found = strongestNear(onset, at, lag * 0.12);
    const settled = onset[found] > 0.05 ? at + (found - at) * 0.6 : at;
    beats.push(Math.max(0, settled * HOP_SECONDS));
    at = settled + lag;
  }
  return beats;
}

export function loudnessPeaks(samples, sampleRate, perSecond) {
  const step = Math.floor(sampleRate / perSecond);
  const peaks = [];
  for (let i = 0; i < samples.length; i += step) {
    let peak = 0;
    for (let j = i; j < Math.min(i + step, samples.length); j += 4) peak = Math.max(peak, Math.abs(samples[j]));
    peaks.push(Math.round(peak * 100) / 100);
  }
  return peaks;
}
