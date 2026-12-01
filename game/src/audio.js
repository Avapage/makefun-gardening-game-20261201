// Sprout Rush — sound. One job: every effect is a short synthesised
// WebAudio blip, so the game needs no audio files. Silent until the first
// key or click, and safe when audio is unavailable.
let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
  } catch {
    audioCtx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!audioCtx || muted) return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch {
    // A failed blip must never break the game loop.
  }
}

function noiseBurst(dur, vol, lowpass) {
  if (!audioCtx || muted) return;
  try {
    const now = audioCtx.currentTime;
    const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
  } catch {
    // Silence is fine; the game goes on.
  }
}

export function sfxPlant() {
  tone(320, 0.09, 'triangle', 0.16, 180);
  noiseBurst(0.06, 0.08, 900);
}

export function sfxWater() {
  noiseBurst(0.28, 0.14, 1400);
  tone(520, 0.12, 'sine', 0.05, 700);
}

export function sfxHarvest(combo) {
  const base = 520 + Math.min(combo, 5) * 70;
  tone(base, 0.1, 'triangle', 0.18, base * 1.4);
  tone(base * 1.5, 0.14, 'triangle', 0.14, base * 1.9);
}

export function sfxSquish() {
  noiseBurst(0.09, 0.2, 500);
  tone(160, 0.1, 'sine', 0.16, 60);
}

export function sfxHurt() {
  tone(220, 0.25, 'sawtooth', 0.14, 90);
}

export function sfxBee() {
  tone(880, 0.08, 'sine', 0.07, 1320);
  tone(1174, 0.12, 'sine', 0.07, 1568);
}

export function sfxDay() {
  tone(523, 0.12, 'triangle', 0.15);
  setTimeout(() => tone(659, 0.12, 'triangle', 0.15), 110);
  setTimeout(() => tone(784, 0.2, 'triangle', 0.15), 220);
}

export function sfxGameOver() {
  tone(392, 0.2, 'triangle', 0.16, 370);
  setTimeout(() => tone(311, 0.2, 'triangle', 0.16, 294), 180);
  setTimeout(() => tone(233, 0.4, 'triangle', 0.16, 220), 360);
}

export function sfxClick() {
  tone(660, 0.05, 'square', 0.06);
}

export function sfxWilt() {
  tone(300, 0.18, 'sine', 0.1, 140);
}
