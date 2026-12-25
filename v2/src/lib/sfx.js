// Tiny Web Audio cues, ported from the original app. Every call takes the current
// state so the "sound" setting is respected.
let ac = null;
function tone(freq, dur, type = 'sine', vol = 0.12, at = 0) {
  try {
    ctx();
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    const t0 = ac.currentTime + at;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur);
  } catch { /* audio unavailable */ }
}
const on = (s) => s?.settings?.sound !== false;

// --- desk foley, synthesised: pencil taps, paper, coins on wood -------------
let noiseBuf = null;
function ctx() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  if (ac.state === 'suspended') ac.resume();
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return ac;
}
/** Filtered noise burst: type/freq/q shape the material, dur the length. */
function noise({ at = 0, dur = 0.04, vol = 0.3, type = 'bandpass', freq = 3000, q = 1, sweep = 0 }) {
  try {
    const c = ctx(); const t0 = c.currentTime + at;
    const src = c.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(freq * sweep, t0 + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
  } catch { /* audio unavailable */ }
}
/** Struck metal: inharmonic partials with a fast decay. */
function metal(at = 0, base = 2100, vol = 0.09, dur = 0.35) {
  [1, 1.62, 2.43, 3.17].forEach((m, i) => tone(base * m * (0.98 + Math.random() * 0.04), dur / (1 + i * 0.6), 'sine', vol / (1 + i * 0.7), at));
}
const pencil = (at = 0, vol = 0.35) => { noise({ at, dur: 0.025, vol, type: 'highpass', freq: 2600, q: 0.7 }); tone(1900, 0.02, 'triangle', 0.03, at); };
const wood = (at = 0, vol = 0.25) => { tone(180, 0.07, 'sine', vol * 0.6, at); noise({ at, dur: 0.05, vol, type: 'bandpass', freq: 900, q: 2.5 }); };
const paper = (at = 0, vol = 0.12, dur = 0.16) => noise({ at, dur, vol, type: 'bandpass', freq: 2200, q: 0.6, sweep: 2.2 });
const coinDrop = (at = 0, vol = 1) => { wood(at, 0.18 * vol); metal(at + 0.005, 2300 + Math.random() * 300, 0.08 * vol); metal(at + 0.09, 2500, 0.04 * vol, 0.2); };
// Haptics: Android has navigator.vibrate; iPhone (iOS 18+) has no API, but
// toggling a hidden native switch gives a real Taptic tick inside a tap.
let sw = null;
function iosTick() {
  if (!sw) {
    sw = document.createElement('label');
    sw.setAttribute('aria-hidden', 'true');
    sw.style.cssText = 'position:fixed;left:-100px;top:0;opacity:0;pointer-events:none';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
    sw.appendChild(i); document.body.appendChild(sw);
  }
  sw.click();
}
const buzz = (s, p) => {
  if (s?.settings?.vibrate === false) return;
  if (navigator.vibrate) { navigator.vibrate(p); return; }
  const n = Array.isArray(p) ? Math.min(3, Math.ceil(p.length / 2)) : 1;
  for (let k = 0; k < n; k++) setTimeout(iosTick, k * 90);
};
export const haptic = (s, kind = 'light') => buzz(s, kind === 'heavy' ? [20, 40, 20, 40, 30] : kind === 'success' ? [12, 50, 18] : 8);

export const sfx = {
  tick: (s) => { if (on(s)) pencil(0, 0.28); buzz(s, 8); },
  coin: (s) => { if (on(s)) { pencil(0, 0.3); coinDrop(0.05); } buzz(s, 15); },
  big: (s) => { if (on(s)) { pencil(0, 0.3); [0.05, 0.12, 0.2, 0.26].forEach((t, i) => coinDrop(t, 1 - i * 0.15)); } buzz(s, [15, 20, 30]); },
  levelUp: (s) => { if (on(s)) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.08)); buzz(s, [20, 30, 40]); },
  achievement: (s) => { if (on(s)) { tone(659, 0.12, 'triangle'); tone(880, 0.15, 'triangle', 0.12, 0.1); tone(1319, 0.25, 'sine', 0.1, 0.22); } buzz(s, [30, 50, 30]); },
  done: (s) => { if (on(s)) [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.15)); buzz(s, [40, 60, 40]); },
  // Rising pentatonic: each step in a combo sounds a little brighter.
  combo: (s, n) => {
    if (on(s)) { const base = 660 * Math.pow(2, Math.min(n - 1, 8) * 3 / 12); tone(base, 0.09, 'triangle', 0.12); tone(base * 1.5, 0.14, 'sine', 0.1, 0.06); if (n >= 4) tone(base * 2, 0.18, 'sine', 0.07, 0.12); }
    buzz(s, Array.from({ length: Math.min(n, 5) }, () => 12));
  },
  cash: (s) => { if (on(s)) { paper(0, 0.1, 0.12); [0.08, 0.14, 0.19, 0.25, 0.32].forEach((t, i) => coinDrop(t, 1 - i * 0.12)); } buzz(s, [10, 40, 10]); },
  // Soft, wooden tap for navigation and toggles.
  nav: (s) => { if (on(s)) paper(0, 0.07, 0.09); buzz(s, 6); },
  habit: (s, done) => { if (on(s)) { if (done) { pencil(0, 0.32); pencil(0.07, 0.22); tone(1480, 0.12, 'sine', 0.04, 0.08); } else wood(0, 0.12); } buzz(s, done ? [10, 30, 10] : 6); },
  flip: (s) => { if (on(s)) { paper(0, 0.14, 0.18); wood(0.16, 0.1); } buzz(s, 10); },
  water: (s) => { if (on(s)) { tone(1200, 0.12, 'sine', 0.05); tone(700, 0.18, 'sine', 0.04, 0.05); noise({ at: 0.04, dur: 0.12, vol: 0.05, type: 'lowpass', freq: 1200 }); } buzz(s, 8); },
  box: (s) => { if (on(s)) { wood(0, 0.22); wood(0.12, 0.16); metal(0.22, 1800, 0.05); } buzz(s, [12, 40, 12]); },
  shake: (s, k = 0) => { if (on(s)) wood(0, 0.06 + k * 0.1); buzz(s, 6); },
  burst: (s) => { if (on(s)) { paper(0, 0.18, 0.3); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, 0.08 + i * 0.05)); } buzz(s, [20, 40, 20, 40, 30]); },
  clink: (s) => { if (on(s)) coinDrop(0, 0.7); },
  dusk: (s) => { if (on(s)) [784, 659, 523, 392].forEach((f, i) => tone(f, 0.5, 'sine', 0.06, i * 0.14)); buzz(s, [10, 60, 10]); },
  error: (s) => { if (on(s)) { tone(220, 0.08, 'square', 0.08); tone(180, 0.12, 'square', 0.08, 0.06); } buzz(s, [10, 30, 10]); },
};

// --- ambience for the night focus mode ------------------------------------
// Rain: bright filtered noise with stray drops. Szum: warm brown noise.
// Kawiarnia: low murmur with the odd cup on a saucer.
let amb = null;
export const ambient = {
  play(kind) {
    ambient.stop();
    if (kind === 'none') return;
    try {
      const c = ctx();
      const len = c.sampleRate * 4;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'rain') d[i] = w;
        else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // brown
      }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter();
      const g = c.createGain(); g.gain.value = 0;
      if (kind === 'rain') { f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = 0.4; }
      else if (kind === 'cafe') { f.type = 'lowpass'; f.frequency.value = 700; }
      else { f.type = 'lowpass'; f.frequency.value = 420; }
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start();
      g.gain.linearRampToValueAtTime(kind === 'rain' ? 0.12 : 0.35, c.currentTime + 1.5);
      const timers = [];
      const sprinkle = () => {
        if (!amb) return;
        if (kind === 'rain') noise({ dur: 0.03, vol: 0.05 + Math.random() * 0.06, type: 'highpass', freq: 3000 + Math.random() * 3000 });
        if (kind === 'cafe' && Math.random() < 0.35) metal(0, 2600 + Math.random() * 900, 0.015 + Math.random() * 0.02, 0.4);
        timers.push(setTimeout(sprinkle, kind === 'rain' ? 40 + Math.random() * 180 : 900 + Math.random() * 3000));
      };
      amb = { src, g, timers, c };
      sprinkle();
    } catch { /* audio unavailable */ }
  },
  stop() {
    if (!amb) return;
    const { src, g, timers, c } = amb; amb = null;
    timers.forEach(clearTimeout);
    try { g.gain.cancelScheduledValues(c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.6); src.stop(c.currentTime + 0.7); } catch { /* ignore */ }
  },
};
