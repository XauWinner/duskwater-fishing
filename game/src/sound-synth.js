// Procedural WebAudio sound, all synthesized here: cast whoosh, splash, the
// bite plip, reel clicks, line strain creak, catch chime, coin clink, and a
// soft water ambience. No audio files, nothing fetched. M toggles mute.

let ctx = null;
let master = null;
let muted = false;

function ensureAudio() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbience();
  } catch {
    return false;
  }
  return true;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export const isMuted = () => muted;

/** Browsers want a user gesture first; call from any key or click. */
export function unlockAudio() {
  if (ensureAudio() && ctx.state === 'suspended') ctx.resume();
}

function tone(freqFrom, freqTo, seconds, type = 'sine', gain = 0.2, when = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, gain = 0.25, when = 0, sweepTo = null) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

function startAmbience() {
  // Looping filtered noise, slowly breathing — water against the dock posts.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const playCastWhoosh = () => noiseBurst(0.42, 900, 0.16, 0, 2600);
export const playSplash = (big = false) => { noiseBurst(big ? 0.55 : 0.32, big ? 700 : 1100, big ? 0.4 : 0.24, 0, 300); };
export const playNibble = () => tone(880, 620, 0.09, 'sine', 0.10);
export const playBitePlip = () => { tone(1240, 480, 0.16, 'sine', 0.26); tone(1860, 900, 0.12, 'triangle', 0.14, 0.03); };
export const playHookSet = () => { noiseBurst(0.14, 1800, 0.2); tone(300, 520, 0.12, 'triangle', 0.16); };
export const playReelClick = () => noiseBurst(0.03, 3200, 0.07);
export const playLineStrain = () => tone(140, 210, 0.18, 'sawtooth', 0.045);
export const playLineSnap = () => { noiseBurst(0.1, 4000, 0.3); tone(900, 120, 0.3, 'sawtooth', 0.12); };
export const playCatchChime = (rare = false) => {
  const notes = rare ? [659, 880, 1175, 1568] : [523, 659, 784];
  notes.forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.20, i * 0.09));
};
export const playCoinClink = () => { tone(2093, 2093, 0.09, 'square', 0.06); tone(2637, 2637, 0.14, 'square', 0.06, 0.06); };
export const playBuyThunk = () => { tone(220, 140, 0.16, 'triangle', 0.22); playCoinClink(); };
export const playOrderDone = () => { [784, 988, 1319].forEach((f, i) => tone(f, f, 0.3, 'triangle', 0.18, i * 0.1)); };
export const playUiTap = () => tone(660, 660, 0.06, 'triangle', 0.10);
