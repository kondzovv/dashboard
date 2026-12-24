// Tiny Web Audio cues, ported from the original app. Every call takes the current
// state so the "sound" setting is respected.
let ac = null;
function tone(freq, dur, type = 'sine', vol = 0.12, at = 0) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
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
  tick: (s) => { if (on(s)) tone(800, 0.05, 'sine', 0.06); buzz(s, 8); },
  coin: (s) => { if (on(s)) { tone(880, 0.08); tone(1320, 0.12, 'sine', 0.1, 0.05); } buzz(s, 15); },
  big: (s) => { if (on(s)) [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'sine', 0.12, i * 0.06)); buzz(s, [15, 20, 30]); },
  levelUp: (s) => { if (on(s)) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.08)); buzz(s, [20, 30, 40]); },
  achievement: (s) => { if (on(s)) { tone(659, 0.12, 'triangle'); tone(880, 0.15, 'triangle', 0.12, 0.1); tone(1319, 0.25, 'sine', 0.1, 0.22); } buzz(s, [30, 50, 30]); },
  done: (s) => { if (on(s)) [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.15)); buzz(s, [40, 60, 40]); },
  // Rising pentatonic: each step in a combo sounds a little brighter.
  combo: (s, n) => {
    if (on(s)) { const base = 660 * Math.pow(2, Math.min(n - 1, 8) * 3 / 12); tone(base, 0.09, 'triangle', 0.12); tone(base * 1.5, 0.14, 'sine', 0.1, 0.06); if (n >= 4) tone(base * 2, 0.18, 'sine', 0.07, 0.12); }
    buzz(s, Array.from({ length: Math.min(n, 5) }, () => 12));
  },
  cash: (s) => { if (on(s)) { tone(1568, 0.06, 'square', 0.04); tone(2093, 0.25, 'sine', 0.1, 0.07); tone(2637, 0.3, 'sine', 0.06, 0.14); } buzz(s, [10, 40, 10]); },
  // Soft, wooden tap for navigation and toggles.
  nav: (s) => { if (on(s)) tone(520, 0.035, 'sine', 0.04); buzz(s, 6); },
  habit: (s, done) => { if (on(s)) { if (done) { tone(988, 0.07, 'triangle', 0.1); tone(1480, 0.12, 'sine', 0.07, 0.05); } else tone(440, 0.06, 'sine', 0.05); } buzz(s, done ? [10, 30, 10] : 6); },
  flip: (s) => { if (on(s)) { tone(300, 0.08, 'triangle', 0.05); tone(600, 0.1, 'sine', 0.05, 0.06); } buzz(s, 10); },
  error: (s) => { if (on(s)) { tone(220, 0.08, 'square', 0.08); tone(180, 0.12, 'square', 0.08, 0.06); } buzz(s, [10, 30, 10]); },
};
