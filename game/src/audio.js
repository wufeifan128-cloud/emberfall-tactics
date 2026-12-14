// Synthesised WebAudio sounds: no audio files, everything is oscillators/noise.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
function noise(dur, gain, freq) {
  const a = ac(); if (!a) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination); src.start();
}
export const sfx = {
  select: () => tone(660, 0.07, 'sine', 0.05),
  move: () => noise(0.12, 0.05, 500),
  swing: () => noise(0.14, 0.12, 1800),
  hit: () => { tone(160, 0.16, 'square', 0.09, 70); noise(0.12, 0.1, 900); },
  miss: () => noise(0.18, 0.06, 2600),
  bow: () => tone(900, 0.16, 'sawtooth', 0.04, 300),
  fire: () => { noise(0.4, 0.16, 400); tone(90, 0.4, 'sine', 0.14, 40); },
  heal: () => { tone(523, 0.22, 'sine', 0.06); setTimeout(() => tone(784, 0.3, 'sine', 0.06), 110); },
  death: () => tone(300, 0.5, 'triangle', 0.1, 60),
  turn: () => tone(440, 0.12, 'sine', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.09), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 170)),
};
