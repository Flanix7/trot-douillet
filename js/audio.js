/** Musique et bruitages générés en code (originaux, aucun sample tiers). */

let ctx;
let musicNodes = [];
let musicOn = true;
let soundOn = true;
let started = false;
let musicGain;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setMusic(on) {
  musicOn = on;
  if (musicGain) musicGain.gain.setTargetAtTime(on ? 0.07 : 0, ac().currentTime, 0.2);
  if (on) startMusic();
}

export function setSound(on) {
  soundOn = on;
}

export function isMusicOn() { return musicOn; }
export function isSoundOn() { return soundOn; }

export function unlockAudio() {
  ac();
  if (musicOn) startMusic();
}

function startMusic() {
  const c = ac();
  if (started) {
    if (musicGain) musicGain.gain.setTargetAtTime(musicOn ? 0.07 : 0, c.currentTime, 0.2);
    return;
  }
  started = true;
  musicGain = c.createGain();
  musicGain.gain.value = musicOn ? 0.07 : 0;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1200;
  filter.Q.value = 0.7;
  musicGain.connect(filter);
  filter.connect(c.destination);

  // Soft pad (two detuned sines)
  const padNotes = [174.61, 220.0, 261.63]; // F3 A3 C4
  padNotes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = f;
    o.detune.value = i * 6;
    g.gain.value = 0.22;
    o.connect(g);
    g.connect(musicGain);
    o.start();
    musicNodes.push(o);
  });

  // Slow pentatonic melody (F major pentatonic)
  const melody = [349.23, 392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0];
  const lead = c.createOscillator();
  const leadGain = c.createGain();
  lead.type = "triangle";
  leadGain.gain.value = 0;
  lead.connect(leadGain);
  leadGain.connect(musicGain);
  lead.start();
  musicNodes.push(lead);

  const pulse = c.createOscillator();
  const pulseG = c.createGain();
  pulse.type = "sine";
  pulse.frequency.value = 87.31;
  pulseG.gain.value = 0.12;
  pulse.connect(pulseG);
  pulseG.connect(musicGain);
  pulse.start();
  musicNodes.push(pulse);

  let step = 0;
  const tick = () => {
    if (!ctx) return;
    const t = ctx.currentTime;
    const f = melody[step % melody.length];
    lead.frequency.setValueAtTime(f, t);
    leadGain.gain.cancelScheduledValues(t);
    leadGain.gain.setValueAtTime(0, t);
    leadGain.gain.linearRampToValueAtTime(0.18, t + 0.08);
    leadGain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    step++;
  };
  tick();
  setInterval(tick, 1800);
}

function beep({ freq = 440, dur = 0.12, type = "sine", vol = 0.12, slide, noise = false }) {
  if (!soundOn) return;
  const c = ac();
  const t = c.currentTime;
  if (noise) {
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = c.createBufferSource();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    src.buffer = buf;
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start();
    return;
  }
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(t + dur + 0.02);
}

export const sfx = {
  click() { beep({ freq: 720, dur: 0.06, type: "triangle", vol: 0.07 }); },
  dice() {
    beep({ freq: 180, dur: 0.18, noise: true, vol: 0.18 });
    setTimeout(() => beep({ freq: 240, dur: 0.12, noise: true, vol: 0.12 }), 80);
    setTimeout(() => beep({ freq: 520, dur: 0.08, type: "square", vol: 0.04 }), 200);
  },
  move() { beep({ freq: 320, dur: 0.07, type: "triangle", vol: 0.08, slide: 280 }); },
  exit() { beep({ freq: 420, dur: 0.14, type: "sine", vol: 0.1, slide: 560 }); },
  capture() {
    beep({ freq: 300, dur: 0.25, type: "sawtooth", vol: 0.07, slide: 90 });
    beep({ freq: 800, dur: 0.2, noise: true, vol: 0.14 });
  },
  arrive() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => beep({ freq: f, dur: 0.2, type: "sine", vol: 0.1 }), i * 90));
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep({ freq: f, dur: 0.35, type: "triangle", vol: 0.11 }), i * 140));
  },
  illegal() { beep({ freq: 140, dur: 0.14, type: "square", vol: 0.05 }); },
  toast() { beep({ freq: 880, dur: 0.1, type: "sine", vol: 0.06 }); },
};
