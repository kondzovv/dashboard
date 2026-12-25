// Celebration engine: every "win" in the app goes through here so the effects stay
// on-brand (the Horyzont mark: a sun rising over a horizon line) and consistent.
//
//   fx.burst(el)            small sunrise + rays where you clicked
//   fx.coins(el, n)         coin-marks fly into the Monety counter (data-coin-target)
//   fx.combo(el, n)         "×3" combo chip
//   fx.cash(amount)         "+260 zł" register-style ticker
//   fx.sunrise({...})       full-screen horizon moment (queued, one at a time)
//   fx.confetti()           brand confetti fountain from the bottom edge
//
// finishTask() wires a task completion to all of the above.
import { popFrom } from './fx';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, animate } from 'motion/react';
import { completeTask, todaysTasks, fmtInt } from '../lib/logic';
import { sfx } from '../lib/sfx';

const SUN = '#F3CF52', SUN_DEEP = '#E2B72C', INK = '#1E1E1C', CREAM = '#F3F1EA';
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let seq = 0;
const fire = (type, detail = {}) => window.dispatchEvent(new CustomEvent('celebrate', { detail: { id: ++seq, type, ...detail } }));
const center = (el) => {
  const r = el?.getBoundingClientRect?.();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
};

export const fx = {
  burst: (el, tone = 'sun') => !reduced() && fire('burst', { ...center(el), tone }),
  coins: (el, n) => {
    const target = document.querySelector('[data-coin-target]');
    if (!target || reduced()) { window.dispatchEvent(new Event('coinhit')); return; }
    fire('coins', { from: center(el), to: center(target), n: Math.max(1, Math.min(9, Math.round(n / 8) + 2)) });
  },
  combo: (el, n) => fire('combo', { ...center(el), n }),
  cash: (amount) => fire('cash', { amount }),
  sunrise: (o) => fire('sunrise', o),
  confetti: (power = 1) => !reduced() && fire('confetti', { power }),
  ping: (selector) => { const el = document.querySelector(selector); if (el) fire('burst', { ...center(el), tone: 'ink' }); },
};

// --- combo: completions less than 2 minutes apart chain up --------------------
let lastWin = 0; let chain = 0;
function bumpCombo() {
  const now = Date.now();
  chain = now - lastWin < 120000 ? chain + 1 : 1;
  lastWin = now;
  return chain;
}

/** Complete a task with the full reward choreography. Returns the result or null. */
const ymd0 = () => new Date().toISOString().slice(0, 10);
function popBoost(el) { setTimeout(() => popFrom(el, 'Bonus ×2'), 350); }

export function finishTask({ mutate, state, pushToast }, task, el) {
  {
    const t = ymd0();
    const done = state.tasks.filter((x) => x.id === task.id || (x.completed && (x.lastCompletedAt || '').slice(0, 10) === t));
    setConfettiColors(done.map((x) => state.categories.find((c) => c.id === x.categoryId)?.color));
  }
  const res = mutate((s) => {
    const streakBefore = s.streak || 0;
    const r = completeTask(s, task.id);
    if (!r) return null;
    const today = todaysTasks(s);
    r.allDone = today.length > 1 && today.every((t) => t.completed);
    r.firstToday = today.filter((t) => t.completed).length === 1;
    r.streakUp = (s.streak || 0) > streakBefore ? s.streak : 0;
    r.dayCoins = s.history[s.history.length - 1]?.coins || r.reward;
    return r;
  });
  if (!res) return null;
  const n = bumpCombo();
  fx.burst(el);
  fx.coins(el, res.reward);
  if (n >= 2) { fx.combo(el, n); sfx.combo(state, n); } else if (res.reward >= 30) sfx.big(state); else sfx.coin(state);
  if (res.streakUp) setTimeout(() => { fx.ping('[data-streak-target]'); pushToast(`Seria: ${res.streakUp} ${res.streakUp === 1 ? 'dzień' : 'dni'}`, 'Kolejny dzień z rzędu', 'gold'); }, 700);
  if (res.allDone) setTimeout(() => { sfx.done(state); fx.sunrise({ kind: 'day', title: 'Dzień zamknięty', sub: `Wszystkie dzisiejsze zadania zrobione · +${fmtInt(res.dayCoins)} monet dziś`, stat: `+${fmtInt(res.dayCoins)}` }); }, 650);
  if (res.leveledUp) setTimeout(() => sfx.levelUp(state), 650);
  if (res.box) setTimeout(() => { sfx.box(state); pushToast('Nowe pudełko', 'Za każde 5 zadań · otwórz je w nagłówku', 'gold'); window.dispatchEvent(new Event('box-new')); }, res.allDone ? 2600 : 900);
  if (res.boosted) popBoost(el);
  return res;
}

// =============================================================================
// Overlay
// =============================================================================
export function Celebrations() {
  const [items, setItems] = useState([]);
  const [queue, setQueue] = useState([]);
  const canvas = useRef(null);
  const confetti = useConfetti(canvas);

  useEffect(() => {
    const f = (e) => {
      const d = e.detail;
      if (d.type === 'sunrise') { setQueue((q) => [...q, d]); return; }
      if (d.type === 'confetti') { confetti(d.power); return; }
      setItems((x) => [...x, d]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== d.id)), d.type === 'cash' ? 1900 : 1500);
    };
    window.addEventListener('celebrate', f);
    return () => window.removeEventListener('celebrate', f);
  }, [confetti]);

  const current = queue[0];
  const dismiss = () => setQueue((q) => q.slice(1));

  return (
    <>
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-[70] size-full" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
        {items.map((it) => {
          if (it.type === 'burst') return <Burst key={it.id} {...it} />;
          if (it.type === 'coins') return <CoinFlight key={it.id} {...it} />;
          if (it.type === 'combo') return <Combo key={it.id} {...it} />;
          if (it.type === 'cash') return <Cash key={it.id} {...it} />;
          return null;
        })}
      </div>
      <AnimatePresence>{current && <Sunrise key={current.id} {...current} onDone={dismiss} confetti={confetti} />}</AnimatePresence>
    </>
  );
}

/** Mini sunrise where you clicked: a half sun pops over a short horizon, rays flick out. */
function Burst({ x, y, tone }) {
  const c = tone === 'ink' ? INK : SUN_DEEP;
  const rays = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <div className="absolute" style={{ left: x, top: y }}>
      <motion.span className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2" style={{ borderColor: c, width: 20, height: 20 }}
        initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
      {rays.map((a, i) => (
        <motion.span key={i} className="absolute h-[3px] w-3 origin-left rounded-full" style={{ background: i % 2 ? c : INK, rotate: `${(a * 180) / Math.PI}deg` }}
          initial={{ x: 0, y: 0, opacity: 1, scaleX: 0.4 }}
          animate={{ x: Math.cos(a) * 34, y: Math.sin(a) * 34, opacity: 0, scaleX: 1.4 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.04 }} />
      ))}
      <motion.svg width="36" height="36" viewBox="0 0 36 36" className="absolute -translate-x-1/2 -translate-y-1/2 overflow-visible"
        initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.55, duration: 0.35 }}>
        <clipPath id={`h${x}${y}`}><rect x="0" y="0" width="36" height="19" /></clipPath>
        <motion.circle cx="18" cy="19" r="10" fill={SUN} clipPath={`url(#h${x}${y})`} initial={{ y: 12 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }} />
        <motion.line x1="2" x2="34" y1="21" y2="21" stroke={INK} strokeWidth="2.5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3 }} />
      </motion.svg>
    </div>
  );
}

/** The brand coin: the Horyzont mark in miniature. */
export function CoinMark({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9.2" fill={CREAM} stroke={INK} strokeWidth="1.2" />
      <path d="M3.2 9.4a6.8 6.8 0 0 1 13.6 0Z" fill={SUN_DEEP} />
      <path d="M4.2 11.6h11.6a6 6 0 0 1-11.6 0Z" fill={INK} />
    </svg>
  );
}

function CoinFlight({ from, to, n }) {
  useEffect(() => {
    const ts = Array.from({ length: n }, (_, i) => setTimeout(() => window.dispatchEvent(new Event('coinhit')), 620 + i * 70));
    return () => ts.forEach(clearTimeout);
  }, [n]);
  return Array.from({ length: n }, (_, i) => {
    const spread = (i - (n - 1) / 2) * 16;
    const lift = 90 + Math.random() * 60;
    const mx = (from.x + to.x) / 2 + spread * 3;
    const my = Math.min(from.y, to.y) - lift;
    return (
      <motion.div key={i} className="absolute -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_6px_8px_rgb(0_0_0/0.18)]"
        initial={{ left: from.x + spread, top: from.y, scale: 0.3, rotate: 0, opacity: 0 }}
        animate={{ left: [from.x + spread, mx, to.x], top: [from.y, my, to.y], scale: [0.3, 1.15, 0.55], rotate: [0, 200, 360], opacity: [0, 1, 1] }}
        transition={{ duration: 0.75, delay: i * 0.07, ease: [0.45, 0, 0.2, 1], times: [0, 0.45, 1] }}>
        <CoinMark size={20} />
      </motion.div>
    );
  });
}

function Combo({ x, y, n }) {
  const hot = n >= 4;
  return (
    <motion.div className="absolute" style={{ left: x, top: y - 46 }}
      initial={{ opacity: 0, scale: 0.4, rotate: -14, y: 10 }} animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.25, 1, 0.9], rotate: [-14, 6, -4, -4], y: [10, 0, -6, -26] }}
      transition={{ duration: 1.35, times: [0, 0.2, 0.7, 1] }}>
      <span className={`block -translate-x-1/2 rounded-lg px-2.5 py-1 num text-[13px] font-medium whitespace-nowrap shadow-[var(--shadow-pop)] ${hot ? 'bg-ink text-sun' : 'bg-sun text-ink'}`}>
        Combo ×{n}
      </span>
    </motion.div>
  );
}

/** "+260 zł" rolls up from the bottom like a till receipt. */
function Cash({ amount }) {
  const digits = `+${fmtInt(amount)} zł`;
  return (
    <motion.div className="absolute inset-x-0 bottom-[22%] flex justify-center"
      initial={{ opacity: 0, y: 40 }} animate={{ opacity: [0, 1, 1, 0], y: [40, 0, 0, -30] }} transition={{ duration: 1.8, times: [0, 0.15, 0.75, 1] }}>
      <div className="flex items-center gap-3 rounded-2xl bg-ink py-2.5 pr-5 pl-3 text-white shadow-[var(--shadow-pop)]">
        <CoinMark size={30} />
        <span className="num flex overflow-hidden text-3xl font-normal">
          {digits.split('').map((ch, i) => (
            <motion.span key={i} initial={{ y: '110%' }} animate={{ y: '0%' }} transition={{ type: 'spring', stiffness: 300, damping: 22, delay: 0.08 + i * 0.045 }}
              className={ch === '+' ? 'text-sun' : ''}>{ch === ' ' ? '\u00a0' : ch}</motion.span>
          ))}
        </span>
      </div>
    </motion.div>
  );
}

/** Full-screen brand moment: the horizon draws, the sun rises, rays turn, confetti erupts. */
function Sunrise({ kind, title, sub, big, from, stat, onDone, confetti }) {
  const numRef = useRef(null);
  const low = reduced();
  useEffect(() => {
    const t = setTimeout(onDone, low ? 2200 : 3400);
    if (!low) setTimeout(() => confetti(kind === 'level' ? 1.3 : 1), 520);
    let c;
    if (big != null && from != null && numRef.current) {
      c = animate(from, big, { duration: 0.9, delay: 0.75, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (numRef.current) numRef.current.textContent = Math.round(v); } });
    }
    const k = (e) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', k);
    return () => { clearTimeout(t); c?.stop(); window.removeEventListener('keydown', k); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const R = 120;
  const rays = Array.from({ length: 18 }, (_, i) => i * 20);
  return (
    <motion.div role="status" aria-live="polite" onClick={onDone}
      className="fixed inset-0 z-[65] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-canvas/95"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}>

      <div className="relative" style={{ width: R * 3, height: R * 1.5 }}>
        {/* rays */}
        <motion.div className="absolute left-1/2 top-full" initial={{ opacity: 0, rotate: -20 }} animate={{ opacity: 1, rotate: 20 }} transition={{ opacity: { delay: 0.7, duration: 0.6 }, rotate: { duration: 6, ease: 'linear' } }}>
          {rays.map((a) => (
            <span key={a} className="absolute bottom-0 left-0 h-[170px] w-[3px] origin-bottom -translate-x-1/2 rounded-full"
              style={{ rotate: `${a}deg`, background: `linear-gradient(to top, transparent 70%, ${SUN_DEEP} 72%, transparent)` }} />
          ))}
        </motion.div>
        {/* sun, clipped by the horizon */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div className="absolute left-1/2 grid -translate-x-1/2 place-items-center rounded-full"
            style={{ width: R * 2, height: R * 2, top: R * 1.5 - R, background: `radial-gradient(circle at 50% 35%, ${SUN}, ${SUN_DEEP})` }}
            initial={{ y: R * 1.15 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 70, damping: 14, delay: 0.35 }}>
            {big != null && <span ref={numRef} className="num -mt-[38%] text-[88px] leading-none font-normal text-ink">{from ?? big}</span>}
            {big == null && stat && <span className="num -mt-[42%] text-5xl font-normal text-ink">{stat}</span>}
          </motion.div>
        </div>
        {/* horizon + desk lines (the logo's lower half) */}
        <motion.div className="absolute top-full left-[-30vw] h-[6px] w-[calc(100%+60vw)] origin-center rounded-full bg-ink" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }} />
        {[0.72, 0.46, 0.24].map((w, i) => (
          <motion.div key={w} className="absolute left-1/2 h-[4px] -translate-x-1/2 rounded-full bg-ink" style={{ top: `calc(100% + ${16 + i * 13}px)`, width: `${w * 100}%` }}
            initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 - i * 0.25 }} transition={{ delay: 0.45 + i * 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] }} />
        ))}
      </div>

      <div className="relative mt-24 px-6 text-center">
        <h2 className="flex justify-center overflow-hidden pb-1 text-[clamp(2.4rem,7vw,4.5rem)] leading-none font-light tracking-tight">
          {title.split('').map((ch, i) => (
            <motion.span key={i} initial={{ y: '105%' }} animate={{ y: '0%' }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.85 + i * 0.03 }}>{ch === ' ' ? '\u00a0' : ch}</motion.span>
          ))}
        </h2>
        {sub && <motion.p className="mt-3 text-[15px] text-sub" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }}>{sub}</motion.p>}
        <motion.p className="mt-8 text-[13px] text-mute" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>Stuknij, żeby zamknąć</motion.p>
      </div>
    </motion.div>
  );
}

// --- confetti: brand shapes erupting from the horizon (bottom edge) ------------
// The palette follows the categories of the tasks you closed today, so every
// celebration is coloured by the day you actually had.
let palette = [];
export function setConfettiColors(colors) { palette = [...new Set(colors.filter(Boolean))].slice(0, 6); }
function useConfetti(ref) {
  const parts = useRef([]);
  const raf = useRef(0);
  const launchRef = useRef(null);
  if (!launchRef.current) {
    launchRef.current = (power = 1) => {
      const cv = ref.current; if (!cv) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round((innerWidth < 640 ? 70 : 130) * power);
      for (let i = 0; i < count; i++) {
        const side = i % 2 ? 1 : -1;
        const x = innerWidth / 2 + side * Math.random() * innerWidth * 0.45;
        parts.current.push({
          x, y: innerHeight + 10,
          vx: (Math.random() - 0.5) * 7 - side * 1.5, vy: -(11 + Math.random() * 9) * Math.min(1.25, innerHeight / 800 + 0.35),
          r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
          s: 6 + Math.random() * 7, kind: ['sun', 'bar', 'bar', 'dot', 'sun'][i % 5],
          c: (palette.length ? [...palette, SUN, '#fff'] : [SUN, SUN_DEEP, INK, SUN, '#fff'])[i % (palette.length ? palette.length + 2 : 5)], life: 0, wob: Math.random() * 10,
        });
      }
      if (raf.current) return;
      const tick = () => {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        parts.current = parts.current.filter((p) => p.life < 260 && p.y < innerHeight + 40);
        for (const p of parts.current) {
          p.life++; p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.985;
          p.x += p.vx + Math.sin((p.life + p.wob) / 9) * 0.6; p.y += p.vy; p.r += p.vr;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
          ctx.globalAlpha = Math.min(1, (260 - p.life) / 40);
          if (p.kind === 'sun') { // the mark: sun half over ink half
            ctx.fillStyle = SUN_DEEP; ctx.beginPath(); ctx.arc(0, 0, p.s * 0.6, Math.PI, 0); ctx.fill();
            ctx.fillStyle = INK; ctx.fillRect(-p.s * 0.6, p.s * 0.12, p.s * 1.2, p.s * 0.18);
          } else if (p.kind === 'bar') {
            ctx.fillStyle = p.c; ctx.beginPath(); ctx.roundRect(-p.s / 2, -p.s / 6, p.s, p.s / 3, p.s / 6); ctx.fill();
          } else {
            ctx.fillStyle = p.c; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, p.s / 3, 0, Math.PI * 2); ctx.fill(); if (p.c === '#fff') ctx.stroke();
          }
          ctx.restore();
        }
        raf.current = parts.current.length ? requestAnimationFrame(tick) : 0;
        if (!raf.current) ctx.clearRect(0, 0, innerWidth, innerHeight);
      };
      raf.current = requestAnimationFrame(tick);
    };
  }
  return launchRef.current;
}

/** Wraps a value display so it bounces whenever a coin lands. */
export function useCoinHit(ref) {
  useEffect(() => {
    const f = () => ref.current && animate(ref.current, { scale: [1, 1.12, 1], rotate: [0, -3, 0] }, { duration: 0.35, ease: 'easeOut' });
    window.addEventListener('coinhit', f);
    return () => window.removeEventListener('coinhit', f);
  }, [ref]);
}
