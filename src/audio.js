// All sounds are made live with WebAudio: short tones and filtered noise.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }

function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.15, to = freq, at = 0 } = {}) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, { freq = 2000, q = 1, gain = 0.2, at = 0, kind = 'bandpass' } = {}) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = kind; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

const SOUNDS = {
  free: () => noise(0.02, { freq: 3000, gain: 0.05 }),
  springy: () => tone(320, 0.09, { to: 210, gain: 0.08 }),
  stiff: () => noise(0.05, { freq: 700, q: 3, gain: 0.25 }),
  click: () => { noise(0.03, { freq: 4500, q: 4, gain: 0.5 }); tone(2600, 0.04, { type: 'square', gain: 0.04 }); },
  falseset: () => { noise(0.05, { freq: 1500, q: 2, gain: 0.45 }); tone(700, 0.08, { type: 'triangle', gain: 0.1 }); },
  counter: () => tone(140, 0.12, { type: 'triangle', to: 100, gain: 0.25 }),
  overset: () => { tone(95, 0.2, { type: 'square', to: 60, gain: 0.12 }); noise(0.1, { freq: 400, gain: 0.3 }); },
  jammed: () => tone(80, 0.08, { type: 'square', gain: 0.06 }),
  set: () => tone(520, 0.08, { type: 'triangle', to: 480, gain: 0.18 }),
  slip: () => tone(600, 0.2, { to: 180, gain: 0.1 }),
  fall: () => noise(0.03, { freq: 1200, gain: 0.08 }),
  drop: () => { for (let i = 0; i < 4; i++) noise(0.03, { freq: 1800 - i * 200, gain: 0.2, at: i * 0.05 }); },
  tension: () => noise(0.04, { freq: 900, q: 1, gain: 0.12 }),
  open: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { type: 'triangle', gain: 0.12, at: i * 0.09 })),
};

export function play(ev) { if (!muted && SOUNDS[ev]) SOUNDS[ev](); }
