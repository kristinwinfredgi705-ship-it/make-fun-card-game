// Tiny synthesized sound: paper snaps, lantern chimes, tide noise.
// No audio files, no network — WebAudio oscillators shaped by hand.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.05, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.04); },
  play() { noiseBurst(0.09, 0.06); tone(392, 0.12, 'triangle', 0.06, 523); },
  kindle() { tone(784, 0.14, 'sine', 0.07); tone(1175, 0.2, 'sine', 0.06, null, 0.07); },
  strike() { noiseBurst(0.14, 0.09); tone(180, 0.16, 'square', 0.035, 90); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.04, 110); },
  mend() { tone(523, 0.18, 'sine', 0.05); tone(659, 0.22, 'sine', 0.05, null, 0.09); },
  death() { tone(440, 0.3, 'triangle', 0.06, 147); noiseBurst(0.2, 0.03, 0.03); },
  turn() { tone(494, 0.1, 'triangle', 0.045); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.07, null, i * 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.06, null, i * 0.16)); },
  denied() { tone(160, 0.1, 'square', 0.03); },
};
