// audio.js — every sound is synthesised with WebAudio; no audio files.
// A low tide-pad hums under soft plucks for cards, hits and victories.

let ctx = null;
let muted = false;
let padNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  startTidePad();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function startTidePad() {
  if (!ctx || padNodes) return;
  const gain = ctx.createGain(); gain.gain.value = 0.035; gain.connect(ctx.destination);
  const notes = [110, 164.81, 220, 261.63]; // A2 E3 A3 C4 — a drowned minor wash
  const oscs = notes.map((freq, i) => {
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.03;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    osc.connect(gain); osc.start(); lfo.start();
    return osc;
  });
  padNodes = { gain, oscs };
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, freq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cardPlay() { tone(520, 0.12, 'triangle', 0.12, 780); noiseBurst(0.08, 0.05, 2400); },
  attack() { noiseBurst(0.14, 0.16, 900); tone(180, 0.16, 'sawtooth', 0.08, 70); },
  block() { tone(240, 0.18, 'sine', 0.16, 320); tone(480, 0.12, 'triangle', 0.08); },
  hurt() { tone(140, 0.25, 'sawtooth', 0.14, 80); noiseBurst(0.12, 0.1, 500); },
  draw() { noiseBurst(0.06, 0.04, 3200); },
  energy() { tone(880, 0.14, 'sine', 0.1, 1320); },
  coin() { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, null, i * 0.09)); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.13)); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, 0.42, 'sine', 0.13, null, i * 0.18)); },
  click() { tone(700, 0.05, 'triangle', 0.06); },
  turn() { tone(440, 0.1, 'sine', 0.07, 554); },
};
