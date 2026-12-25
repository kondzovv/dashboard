// Third "wow" pack: the habit garden, the coin jar, night focus, reward boxes,
// the year of suns, the card wallet, the evening ritual and the flip counter.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Moon, Pause, Play, ArrowCounterClockwise, X, Gift, Lock, Check, Lightning, Coins, Sparkle } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useTimer, timer } from '../lib/timer';
import { sfx, ambient, haptic } from '../lib/sfx';
import { Card, CardHead, Horizon, Chips } from './ui';
import { fx } from './celebrate';
import { toggleHabit } from './cards2';
import { askMotion, TIERS, tierFor } from './wow';
import { useModals } from './Modals';
import {
  ymd, addDays, weekStart, habitStreak, fmtInt, fmtMoney, MONTHS, MONTHS_GEN, awardCoins, todaysTasks, todayUTC, focusMinutesInRange,
} from '../lib/logic';

const ease = [0.22, 1, 0.36, 1];
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DAYS_FULL = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];

// ===========================================================================
// 1. Habit garden — every habit is a plant; its streak is its height.
const PETALS = ['#f3cf52', '#ff8fa3', '#9fb7ff', '#ffb35c', '#c79bff', '#7fd6b0'];
const STAGES = [
  { h: 10, leaves: 0, label: 'Nasiono' },
  { h: 24, leaves: 1, label: 'Kiełek' },
  { h: 42, leaves: 2, label: 'Sadzonka' },
  { h: 60, leaves: 3, label: 'Roślina' },
  { h: 74, leaves: 3, label: 'Pąk' },
  { h: 86, leaves: 4, label: 'Kwiat' },
];
const stageOf = (n) => (n >= 30 ? 5 : n >= 14 ? 4 : n >= 7 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);

function Plant({ streak, wilted, color, drop, sway }) {
  const st = STAGES[stageOf(streak)];
  const stage = stageOf(streak);
  const top = 120 - st.h;
  const lean = wilted ? 16 : 0;
  const stem = wilted ? '#b59b6e' : '#3f9b6b';
  const leaf = wilted ? '#c9b07e' : '#5cb97f';
  const tipX = 50 + lean, tipY = top + (wilted ? 10 : 0);
  return (
    <svg viewBox="0 0 100 140" className="h-full w-full overflow-visible">
      <ellipse cx="50" cy="124" rx="30" ry="7" fill="#8a6a4a" opacity="0.85" />
      <ellipse cx="50" cy="122" rx="26" ry="5" fill="#a07c57" />
      <g className={wilted || reduced() ? '' : 'plant-sway'} style={{ transformOrigin: '50px 122px', animationDuration: `${sway}s` }}>
        {stage === 0 ? (
          <ellipse cx="50" cy="116" rx="5" ry="3.5" fill={wilted ? '#b59b6e' : '#7a5a3a'} />
        ) : (
          <>
            <path d={`M50 122 C 50 ${122 - st.h * 0.5}, ${50 + lean * 0.3} ${top + 12}, ${tipX} ${tipY}`} stroke={stem} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            {Array.from({ length: st.leaves }, (_, i) => {
              const y = 116 - (i + 1) * (st.h / (st.leaves + 1.2));
              const side = i % 2 ? 1 : -1;
              const rot = wilted ? side * 70 : side * 38;
              return <ellipse key={i} cx={50 + side * 9 + lean * ((122 - y) / st.h) * 0.6} cy={y} rx="9" ry="4.2" fill={leaf} transform={`rotate(${rot} ${50 + side * 9} ${y})`} />;
            })}
            {stage === 4 && !wilted && <ellipse cx={tipX} cy={tipY - 4} rx="5" ry="7" fill={color} stroke="#3f9b6b" strokeWidth="1.5" />}
            {stage === 5 && !wilted && (
              <g transform={`translate(${tipX} ${tipY - 6})`}>
                {Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx="0" cy="-8" rx="4.6" ry="8" fill={color} transform={`rotate(${(i * 360) / 7})`} />)}
                <circle r="5" fill="#f3cf52" stroke="#e2b72c" />
              </g>
            )}
          </>
        )}
      </g>
      <AnimatePresence>
        {drop && (
          <motion.g key={drop} initial={{ y: -40, opacity: 0 }} animate={{ y: tipY - 20, opacity: [0, 1, 1, 0] }} transition={{ duration: 0.7, ease: 'easeIn' }}>
            <path d="M50 0 C 46 8, 44 12, 50 16 C 56 12, 54 8, 50 0Z" fill="#7cc4ff" />
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
  );
}

export function HabitGarden({ delay }) {
  const { state, mutate } = useStore();
  const { open } = useModals();
  const [drops, setDrops] = useState({});
  useEffect(() => {
    const f = (e) => {
      const id = e.detail; setDrops((d) => ({ ...d, [id]: Date.now() }));
      setTimeout(() => sfx.water(state), 450);
      setTimeout(() => setDrops((d) => ({ ...d, [id]: null })), 900);
    };
    window.addEventListener('habit-water', f);
    return () => window.removeEventListener('habit-water', f);
  }, [state]);
  const t = ymd();
  return (
    <Card delay={delay} className="overflow-hidden p-5">
      <CardHead title="Ogród nawyków">
        <span className="text-xs text-mute">Seria to wzrost · 30 dni to kwiat</span>
      </CardHead>
      <div className="thin-scroll -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
        {state.habits.map((h, i) => {
          const streak = habitStreak(h);
          const ever = Object.keys(h.log || {}).length > 0;
          const wilted = streak === 0 && ever;
          const on = !!h.log?.[t];
          return (
            <button key={h.id} onClick={(e) => toggleHabit(mutate, state, h.id, t, e.currentTarget)}
              className="group flex w-24 shrink-0 flex-col items-center rounded-2xl pt-1 pb-2 transition-colors duration-150 hover:bg-white/25"
              aria-label={`${h.name}: ${on ? 'odznacz' : 'podlej'}`}>
              <div className="h-28 w-24 transition-transform duration-300 group-active:scale-95"><Plant streak={streak} wilted={wilted} color={PETALS[i % PETALS.length]} drop={drops[h.id]} sway={3 + (i % 3)} /></div>
              <span className="mt-1 line-clamp-1 max-w-full px-1 text-center text-[13px]">{h.name}</span>
              <span className={`text-xs ${on ? 'text-mint' : 'text-mute'}`}>{wilted ? 'Więdnie' : `${STAGES[stageOf(streak)].label} · ${streak} d`}{on ? ' ✓' : ''}</span>
            </button>
          );
        })}
        <button onClick={() => open('habit')} className="flex w-24 shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 text-[13px] text-sub transition-colors hover:bg-white/25">
          <Plus size={18} /> Posadź nawyk
        </button>
      </div>
    </Card>
  );
}

// ===========================================================================
// 2. Coin jar — a small physics toy that fills with the month's goal.
export function CoinJar({ pct, full, monthName, sound }) {
  const ref = useRef(null);
  const sim = useRef({ coins: [], g: { x: 0, y: 0.35 }, raf: 0, still: 0 });
  const W = 120, H = 150, R = 7.5;
  const target = Math.round(Math.min(100, pct) / 100 * 46);

  useEffect(() => {
    const S = sim.current;
    const isFirst = S.coins.length === 0;
    const add = target - S.coins.length;
    for (let i = 0; i < add; i++) {
      setTimeout(() => {
        S.coins.push({ x: 40 + Math.random() * 40, y: -10 - Math.random() * 20, vx: (Math.random() - 0.5) * 1.5, vy: 0, r: R * (0.9 + Math.random() * 0.2), a: Math.random() * 6 });
        if (!isFirst && i < 6) sfx.clink(sound);
        wake();
      }, (isFirst ? 18 : 120) * i);
    }
    if (add < 0) S.coins.length = target;
    wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  useEffect(() => {
    const f = (e) => { sim.current.g = { x: Math.sin((e.detail.g * Math.PI) / 180) * 0.5, y: 0.35 }; wake(); };
    window.addEventListener('devtilt', f);
    return () => { window.removeEventListener('devtilt', f); cancelAnimationFrame(sim.current.raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function wake() { const S = sim.current; S.still = 0; if (!S.raf) S.raf = requestAnimationFrame(step); }

  function step() {
    const S = sim.current; const cs = S.coins;
    const L = 14, Rt = W - 14, B = H - 10;
    for (const c of cs) { c.vx += S.g.x; c.vy += S.g.y; c.vx *= 0.985; c.vy *= 0.985; c.x += c.vx; c.y += c.vy; }
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < cs.length; i++) {
        const a = cs[i];
        for (let j = i + 1; j < cs.length; j++) {
          const b = cs[j]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 0.01; const m = a.r + b.r;
          if (d < m) { const o = (m - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
            const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const k = rv * 0.6; a.vx += nx * k; a.vy += ny * k; b.vx -= nx * k; b.vy -= ny * k; } }
        }
        if (a.x < L + a.r) { a.x = L + a.r; a.vx *= -0.3; }
        if (a.x > Rt - a.r) { a.x = Rt - a.r; a.vx *= -0.3; }
        if (a.y > B - a.r) { a.y = B - a.r; a.vy *= -0.25; a.vx *= 0.9; }
      }
    }
    draw();
    const moving = cs.some((c) => Math.abs(c.vx) + Math.abs(c.vy) > 0.06);
    S.still = moving ? 0 : S.still + 1;
    S.raf = S.still > 40 ? 0 : requestAnimationFrame(step);
  }

  function draw() {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const body = new Path2D(); body.roundRect(8, 24, W - 16, H - 28, [14, 14, 20, 20]);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(body);
    ctx.save(); ctx.clip(body);
    for (const c of sim.current.coins) {
      const g = ctx.createRadialGradient(c.x - c.r * 0.35, c.y - c.r * 0.35, 1, c.x, c.y, c.r);
      g.addColorStop(0, '#fff3b8'); g.addColorStop(0.55, '#f3cf52'); g.addColorStop(1, '#c4911c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(140,100,10,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.62, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(160,115,15,0.45)'; ctx.stroke();
    }
    ctx.restore();
    // glass
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke(body);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(31,27,22,0.18)'; ctx.stroke(body);
    const hl = ctx.createLinearGradient(14, 0, 30, 0); hl.addColorStop(0, 'rgba(255,255,255,0.75)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.beginPath(); ctx.roundRect(15, 34, 12, H - 56, 6); ctx.fill();
    // neck + lid
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.strokeStyle = 'rgba(31,27,22,0.2)';
    ctx.beginPath(); ctx.roundRect(28, 14, W - 56, 12, 4); ctx.fill(); ctx.stroke();
    if (full) {
      const lg = ctx.createLinearGradient(0, 2, 0, 16); lg.addColorStop(0, '#f6d872'); lg.addColorStop(1, '#c9971f');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.roundRect(22, 2, W - 44, 14, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(26, 5, W - 52, 2);
      ctx.save(); ctx.translate(W / 2, H * 0.52); ctx.rotate(-0.06);
      ctx.fillStyle = '#fbf6e9'; ctx.strokeStyle = 'rgba(31,27,22,0.25)'; ctx.beginPath(); ctx.roundRect(-38, -14, 76, 28, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1f1b16'; ctx.font = '500 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(monthName, 0, 1);
      ctx.restore();
    }
  }

  useEffect(() => { draw(); });
  return <canvas ref={ref} style={{ width: W, height: H }} className="shrink-0 cursor-grab" aria-hidden="true"
    onPointerDown={() => { askMotion(); for (const c of sim.current.coins) { c.vy -= 2 + Math.random() * 3; c.vx += (Math.random() - 0.5) * 3; } sfx.clink(sound); wake(); }} />;
}

// ===========================================================================
// 3. Night focus — the app goes dark, the sun sets as the session runs out.
const AMBIENTS = [{ value: 'none', label: 'Cisza' }, { value: 'rain', label: 'Deszcz' }, { value: 'brown', label: 'Szum' }, { value: 'cafe', label: 'Kawiarnia' }];

export function FocusNight() {
  const t = useTimer();
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const [amb, setAmb] = useState(() => localStorage.getItem('pulpit-ambient') || 'none');
  const [flipMode, setFlipMode] = useState(false);
  const [down, setDown] = useState(false);
  const wasRunning = useRef(t.running);
  const total = t.duration * 60;
  const fresh = !t.running && t.remaining === total;
  const p = total ? (total - t.remaining) / total : 0;
  const mm = String(Math.floor(t.remaining / 60)).padStart(2, '0');
  const ss = String(t.remaining % 60).padStart(2, '0');

  useEffect(() => {
    const f = () => setOpen(true);
    window.addEventListener('focus-night', f);
    return () => window.removeEventListener('focus-night', f);
  }, []);
  useEffect(() => {
    if (t.running && !wasRunning.current && matchMedia('(max-width: 640px)').matches) setOpen(true);
    wasRunning.current = t.running;
  }, [t.running]);
  useEffect(() => { if (fresh && open) setOpen(false); }, [fresh, open]);
  useEffect(() => {
    if (open && t.running) ambient.play(amb); else ambient.stop();
    return () => ambient.stop();
  }, [open, amb, t.running]);
  useEffect(() => {
    if (!open || !flipMode) return;
    const f = (e) => {
      if (e.beta == null) return;
      const isDown = Math.abs(e.beta) > 150 || (Math.abs(e.beta) < 30 && Math.abs(e.gamma) > 150);
      setDown((prev) => {
        if (isDown && !prev) timer.start();
        if (!isDown && prev && Math.abs(e.beta) < 120) { timer.pause(); return false; }
        return isDown || prev;
      });
    };
    window.addEventListener('deviceorientation', f);
    return () => window.removeEventListener('deviceorientation', f);
  }, [open, flipMode]);

  const sunY = 18 + p * 60; // % from top; horizon sits at 70%
  const sunCol = p < 0.5 ? '#ffd34d' : p < 0.8 ? '#ff9a3c' : '#ff5a3c';
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="fn" className="fixed inset-0 z-[72] overflow-hidden text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, #05060f 0%, #0d1030 ${40 - p * 10}%, ${p > 0.6 ? '#4a1d2a' : '#1d2350'} 62%, ${p > 0.6 ? '#ff7a3c' : '#9a5a4a'} 70%, #07080c 70.2%)`, transition: 'background 2s' }} />
          <div className="absolute inset-x-0 top-0 h-[70%] overflow-hidden">
            <div className="absolute rounded-full" style={{ left: `${44 + p * 6}%`, top: `${(sunY / 70) * 100}%`, width: '22vmin', height: '22vmin', translate: '-50% -50%', background: `radial-gradient(circle, #fff6d8 0%, ${sunCol} 45%, transparent 70%)`, filter: 'blur(1px)', transition: 'top 1s linear, left 1s linear' }} />
          </div>
          <div className="absolute inset-x-0 top-[70%] h-[30%] overflow-hidden">
            <div className="absolute rounded-full opacity-30 blur-md" style={{ left: `${44 + p * 6}%`, top: `${(70 - sunY) * 1}%`, width: '22vmin', height: '10vmin', translate: '-50% -50%', background: sunCol }} />
          </div>
          <div className="absolute inset-x-0 top-[70%] h-px bg-white/30" />
          <div className="relative flex h-full flex-col items-center justify-between px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
            <div className="flex w-full items-center justify-between text-sm text-white/55">
              <span className="flex items-center gap-2"><Horizon size={16} sun="var(--color-sun)" line="#fff" /> Focus · {t.duration} min</span>
              <button aria-label="Zwiń" onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-full bg-white/10"><X size={18} /></button>
            </div>
            <div className="text-center">
              <p className="num text-[min(24vw,10rem)] leading-none font-light tracking-tighter">{mm}:{ss}</p>
              <p className="mt-3 text-white/70 [text-shadow:0_1px_12px_rgb(0_0_0/0.6)]">{flipMode ? (down ? 'Telefon odłożony · skupienie trwa' : 'Odłóż telefon ekranem w dół, żeby ruszyć') : t.running ? 'Słońce zajdzie, gdy skończysz' : 'Pauza'}</p>
            </div>
            <div className="flex w-full max-w-md flex-col items-center gap-5">
              <div className="flex items-center gap-4">
                <button aria-label="Od nowa" onClick={() => timer.reset()} className="grid size-12 place-items-center rounded-full bg-white/10"><ArrowCounterClockwise size={20} /></button>
                <button aria-label={t.running ? 'Pauza' : 'Start'} onClick={() => { sfx.tick(state); t.running ? timer.pause() : timer.start(); }} className="grid size-16 place-items-center rounded-full bg-white text-ink"><span>{t.running ? <Pause size={24} weight="fill" /> : <Play size={24} weight="fill" />}</span></button>
                <button aria-label="Odwróć telefon" aria-pressed={flipMode} onClick={() => { askMotion(); setFlipMode((v) => !v); setDown(false); }} className={`grid size-12 place-items-center rounded-full ${flipMode ? 'bg-sun text-ink' : 'bg-white/10'}`}><span className="text-[11px] leading-none">Odłóż</span></button>
              </div>
              <div className="night-chips flex flex-wrap justify-center gap-2">
                {AMBIENTS.map((a) => (
                  <button key={a.value} onClick={() => { setAmb(a.value); localStorage.setItem('pulpit-ambient', a.value); }}
                    className={`h-9 rounded-full px-4 text-[13px] transition-colors ${amb === a.value ? 'bg-white text-ink' : 'bg-white/10 text-white/75 hover:bg-white/15'}`}>{a.label}</button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ===========================================================================
// 4. Reward boxes — one for every 5 tasks. Hold to open.
export const BOX_SKINS = [
  { id: 'aurora', name: 'Zorza', cls: 'skin-aurora' },
  { id: 'noir', name: 'Noir', cls: 'skin-noir' },
  { id: 'sakura', name: 'Sakura', cls: 'skin-sakura' },
];
export const BOX_SKIES = [
  { id: 'lavender', name: 'Lawenda' }, { id: 'ocean', name: 'Ocean' }, { id: 'mint', name: 'Mięta' }, { id: 'peach', name: 'Brzoskwinia' },
];

function rollBox(s) {
  s.boxes = Math.max(0, (s.boxes || 0) - 1);
  const first = !s.boxesOpened;
  s.boxesOpened = (s.boxesOpened || 0) + 1;
  const r = Math.random();
  const skinLeft = BOX_SKINS.filter((x) => !(s.cardSkins || []).includes(x.id));
  const skyLeft = BOX_SKIES.filter((x) => !(s.skies || []).includes(x.id));
  if ((first || r > 0.88) && skinLeft.length) {
    const k = skinLeft[Math.floor(Math.random() * skinLeft.length)];
    s.cardSkins = [...(s.cardSkins || []), k.id];
    return { kind: 'skin', title: `Karta ${k.name}`, sub: 'Rzadki wygląd karty · ustawisz go w Portfelu', skin: k.cls };
  }
  if (r > 0.75 && skyLeft.length) {
    const k = skyLeft[Math.floor(Math.random() * skyLeft.length)];
    s.skies = [...(s.skies || []), k.id];
    return { kind: 'sky', title: `Niebo: ${k.name}`, sub: 'Nowa tapeta · wybierzesz ją w Ustawieniach', sky: k.id };
  }
  if (r > 0.55) {
    s.boostUntil = Math.max(Date.now(), s.boostUntil || 0) + 3600e3;
    return { kind: 'boost', title: 'Bonus ×2', sub: 'Przez godzinę każda moneta liczy się podwójnie' };
  }
  const n = 20 + Math.round(Math.random() * 16) * 5;
  const res = awardCoins(s, n);
  return { kind: 'coins', title: `+${res.gained} monet`, sub: res.boosted ? 'Z bonusem ×2' : 'Prosto do karty', leveledUp: res.leveledUp };
}

export function BoxButton() {
  const { state } = useStore();
  const [n, setN] = useState(0);
  useEffect(() => { const f = () => setN((x) => x + 1); window.addEventListener('box-new', f); return () => window.removeEventListener('box-new', f); }, []);
  const boost = state.boostUntil > Date.now();
  const [, force] = useState(0);
  useEffect(() => { if (!boost) return; const t = setInterval(() => force((x) => x + 1), 30000); return () => clearInterval(t); }, [boost]);
  return (
    <>
      {boost && (
        <span title="Bonus ×2 aktywny" className="lg flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-card px-2.5 text-[13px] text-sub">
          <Lightning size={16} weight="fill" className="text-sun-deep" /><span className="num">×2 · {Math.max(1, Math.round((state.boostUntil - Date.now()) / 60000))} min</span>
        </span>
      )}
      {state.boxes > 0 && (
        <motion.button key={n} onClick={() => window.dispatchEvent(new Event('box-open'))} aria-label={`Pudełka do otwarcia: ${state.boxes}`}
          initial={{ scale: 0.6, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}
          className="lg box-wiggle flex h-9 items-center gap-1.5 rounded-[10px] border border-line bg-sun px-2.5 text-ink">
          <Gift size={16} weight="fill" /><span className="num text-[13px] font-medium">{state.boxes}</span>
        </motion.button>
      )}
    </>
  );
}

export function BoxOpener() {
  const { state, mutate } = useStore();
  const [open, setOpen] = useState(false);
  const [charge, setCharge] = useState(0);
  const [prize, setPrize] = useState(null);
  const holding = useRef(false);
  const raf = useRef(0);
  const lastTick = useRef(0);
  useEffect(() => { const f = () => { setPrize(null); setCharge(0); setOpen(true); sfx.box(state); }; window.addEventListener('box-open', f); return () => window.removeEventListener('box-open', f); }, [state]);

  const loop = (t0, from) => {
    const step = (now) => {
      const dt = (now - t0) / 1000; t0 = now;
      from = holding.current ? Math.min(1, from + dt / 1.4) : Math.max(0, from - dt * 1.5);
      setCharge(from);
      if (holding.current && now - lastTick.current > 140 - from * 90) { lastTick.current = now; sfx.shake(state, from); }
      if (from >= 1) { holding.current = false; burst(); return; }
      raf.current = from > 0 || holding.current ? requestAnimationFrame(step) : 0;
    };
    raf.current = requestAnimationFrame(step);
  };
  const press = () => { if (prize) return; holding.current = true; haptic(state); if (!raf.current) loop(performance.now(), charge); };
  const release = () => { holding.current = false; };
  const burst = () => {
    let p = null;
    mutate((s) => { p = rollBox(s); });
    setPrize(p); sfx.burst(state); fx.confetti(1.2);
    if (p?.leveledUp) sfx.levelUp(state);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const shake = charge * 7;
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="box" className="fixed inset-0 z-[78] flex flex-col items-center justify-center bg-[rgb(10_8_6/0.78)] px-6 text-white backdrop-blur-xl"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Zamknij" onClick={() => setOpen(false)} className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 grid size-10 place-items-center rounded-full bg-white/10"><X size={18} /></button>
          <div className="pointer-events-none absolute size-[60vmin] rounded-full blur-[90px]" style={{ background: `rgb(243 207 82 / ${0.15 + charge * 0.5})` }} />
          {!prize ? (
            <>
              <div className="relative select-none" style={{ perspective: 800, touchAction: 'none' }}
                onPointerDown={press} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}>
                <div className="gift-box" style={{ transform: `translate(${(Math.random() - 0.5) * shake}px, ${(Math.random() - 0.5) * shake}px) rotate(${(Math.random() - 0.5) * shake * 0.8}deg) scale(${1 - charge * 0.06})` }}>
                  <div className="gift-cube">
                    {['front', 'back', 'right', 'left', 'top', 'bottom'].map((f) => <div key={f} className={`gift-face gift-${f}`} />)}
                  </div>
                  <svg viewBox="0 0 160 160" className="pointer-events-none absolute inset-0 size-full" style={{ opacity: charge }}>
                    <path d="M80 10 L74 50 L86 70 L76 110 L84 150" stroke="#fff6cf" strokeWidth="3" fill="none" style={{ filter: 'drop-shadow(0 0 6px #ffd34d)' }} />
                    <path d="M20 60 L52 72 L60 96 L100 104" stroke="#fff6cf" strokeWidth="2.5" fill="none" style={{ filter: 'drop-shadow(0 0 6px #ffd34d)' }} />
                  </svg>
                </div>
              </div>
              <p className="mt-12 text-xl font-light">{charge > 0 ? 'Trzymaj…' : 'Przytrzymaj pudełko, żeby otworzyć'}</p>
              <p className="mt-2 text-sm text-white/50">Masz {state.boxes} {state.boxes === 1 ? 'pudełko' : state.boxes < 5 ? 'pudełka' : 'pudełek'}</p>
            </>
          ) : (
            <motion.div className="flex flex-col items-center text-center" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
              {prize.kind === 'skin' ? (
                <div className={`coin-face coin-front ${prize.skin} relative aspect-[1.586] w-[min(72vw,280px)] rounded-[20px] p-4 text-left`}>
                  <div className="coin-holo" /><div className="coin-shine" />
                  <span className="relative flex items-center gap-2 text-[15px] font-medium"><Horizon size={20} sun="var(--coin-sun)" line="currentColor" /> Pulpit</span>
                </div>
              ) : prize.kind === 'sky' ? (
                <div className={`sky-swatch sky-${prize.sky} size-32 rounded-full`} />
              ) : (
                <div className="grid size-32 place-items-center rounded-full bg-sun text-ink shadow-[0_0_80px_20px_rgb(243_207_82/0.45)]">
                  {prize.kind === 'boost' ? <Lightning size={56} weight="fill" /> : <Coins size={56} weight="fill" />}
                </div>
              )}
              <h2 className="mt-8 text-[clamp(2rem,7vw,3.5rem)] leading-none font-light tracking-tight">{prize.title}</h2>
              <p className="mt-3 text-white/65">{prize.sub}</p>
              <div className="mt-10 flex gap-3">
                {state.boxes > 0 && <button onClick={() => { setPrize(null); setCharge(0); sfx.box(state); }} className="h-11 rounded-full bg-white px-5 text-[15px] text-ink">Otwórz następne ({state.boxes})</button>}
                <button onClick={() => setOpen(false)} className="h-11 rounded-full bg-white/12 px-5 text-[15px]">Zamknij</button>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ===========================================================================
// 5. A year of suns — every day a little sun, brighter the more you did.
export function YearSuns() {
  const { state } = useStore();
  const gridRef = useRef(null);
  const [sel, setSel] = useState(null);
  const data = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = addDays(weekStart(today), -52 * 7);
    const coins = Object.fromEntries((state.history || []).map((h) => [h.date, h.coins]));
    const focus = {}; for (const f of state.focusSessions || []) focus[f.date] = (focus[f.date] || 0) + (f.minutes || 0);
    const days = [];
    for (let i = 0; i < 53 * 7; i++) {
      const d = addDays(start, i); const k = ymd(d);
      if (d > today) { days.push(null); continue; }
      const habits = state.habits.filter((h) => h.log?.[k]).length;
      const c = coins[k] || 0, fm = focus[k] || 0;
      days.push({ d, k, c, habits, fm, score: c + habits * 10 + fm / 2 });
    }
    const max = Math.max(1, ...days.filter(Boolean).map((x) => x.score));
    for (const x of days) if (x) x.lvl = x.score <= 0 ? 0 : Math.min(4, 1 + Math.floor((Math.log(1 + x.score) / Math.log(1 + max)) * 3.999));
    const active = days.filter((x) => x && x.lvl > 0).length;
    return { days, active };
  }, [state.history, state.focusSessions, state.habits]);

  const pick = (e) => {
    const el = gridRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const col = Math.floor(((e.clientX - r.left) / r.width) * 53), row = Math.floor(((e.clientY - r.top) / r.height) * 7);
    if (col < 0 || col > 52 || row < 0 || row > 6) return;
    const i = col * 7 + row;
    if (i !== sel && data.days[i]) { setSel(i); haptic(state); }
  };
  const x = sel != null ? data.days[sel] : null;
  const months = [];
  for (let c = 0; c < 53; c++) { const d = data.days[c * 7]?.d || addDays(data.days[c * 7 - 7]?.d || new Date(), 7); if (d && d.getDate() <= 7) months.push({ c, m: MONTHS[d.getMonth()].slice(0, 3) }); }

  return (
    <Card className="col-span-full p-5 sm:p-6">
      <CardHead title="Rok słońc"><span className="text-xs text-mute num">{data.active} aktywnych dni</span></CardHead>
      <div className="relative mt-4 h-4 text-[11px] text-mute">
        {months.map((m) => <span key={m.c} className="absolute" style={{ left: `${(m.c / 53) * 100}%` }}>{m.m}</span>)}
      </div>
      <div ref={gridRef} className="year-grid mt-1 grid select-none" style={{ gridTemplateColumns: 'repeat(53, 1fr)', gridTemplateRows: 'repeat(7, auto)', gridAutoFlow: 'column', touchAction: 'none' }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); pick(e); }} onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && pick(e)}>
        {data.days.map((x, i) => (
          <span key={i} className="grid aspect-square place-items-center">
            {x && <span className={`sun-cell l${x.lvl} ${sel === i ? 'sel' : ''}`} />}
          </span>
        ))}
      </div>
      <p className="mt-3 min-h-5 text-[13px] text-sub">
        {x ? <><span className="text-ink">{DAYS_FULL[x.d.getDay()]}, {x.d.getDate()} {MONTHS_GEN[x.d.getMonth()]}</span> · {fmtInt(x.c)} monet · {x.habits} {x.habits === 1 ? 'nawyk' : 'nawyki'} · {x.fm} min focus</> : 'Przeciągnij palcem lub kursorem po słońcach'}
      </p>
    </Card>
  );
}

// ===========================================================================
// 6. Card wallet — level cards, feats and box skins, stacked like a Wallet.
export function cardCatalog(state) {
  const focusTotal = (state.focusSessions || []).reduce((a, f) => a + (f.minutes || 0), 0);
  const earned = (state.earnings || []).reduce((a, e) => a + (e.amount || 0), 0);
  const tiers = TIERS.map((t) => ({ id: t.id, name: t.name, cls: `tier-${t.id}`, on: state.level >= t.from, how: `Level ${t.from}`, group: 'Za level' }));
  const feats = [
    { id: 'early', name: 'Ranny ptak', cls: 'skin-early', on: !!state.flags?.early, how: 'Zadanie zrobione przed 7:00' },
    { id: 'week', name: 'Tydzień bez przerwy', cls: 'skin-week', on: (state.bestStreak || 0) >= 7, how: 'Seria 7 dni' },
    { id: 'hundred', name: 'Setka', cls: 'skin-hundred', on: (state.tasksCompleted || 0) >= 100, how: '100 zrobionych zadań' },
    { id: 'focus', name: 'Głęboka woda', cls: 'skin-focus', on: focusTotal >= 600, how: '10 godzin skupienia' },
    { id: 'cash', name: 'Pierwszy tysiąc', cls: 'skin-cash', on: earned >= 1000, how: 'Zarobione 1000 zł' },
  ].map((x) => ({ ...x, group: 'Za wyczyny' }));
  const box = BOX_SKINS.map((k) => ({ id: k.id, name: k.name, cls: k.cls, on: (state.cardSkins || []).includes(k.id), how: 'Z pudełka z nagrodą', group: 'Z pudełek' }));
  return [...tiers, ...feats, ...box];
}
export function activeCardCls(state) {
  const id = state.settings?.cardSkin;
  const c = id && cardCatalog(state).find((x) => x.id === id && x.on);
  return c ? { cls: c.cls, name: c.name } : null;
}

export function Wallet() {
  const { state, mutate } = useStore();
  const cards = cardCatalog(state);
  const [sel, setSel] = useState(null);
  const main = state.settings?.cardSkin || null;
  const CH = 200, PEEK = 46;
  const owned = cards.filter((c) => c.on).length;
  const name = (state.profile?.name || '').split(' ')[0];
  const go = (dir) => { const i = sel == null ? 0 : (sel + dir + cards.length) % cards.length; setSel(i); sfx.flip(state); };
  const height = sel == null ? (cards.length - 1) * PEEK + CH : CH * 2 + 24 + Math.min(cards.length - 1, 5) * 10 + 8;

  return (
    <section>
      <div className="mb-3 flex items-end justify-between px-1">
        <div>
          <h2 className="text-xl font-medium">Portfel kart</h2>
          <p className="text-sm text-mute">Masz {owned} z {cards.length} kart · stuknij, przesuń na boki</p>
        </div>
        {main && <button onClick={() => mutate((s) => { s.settings.cardSkin = null; })} className="text-[13px] text-sub underline underline-offset-4">Karta według levelu</button>}
      </div>
      <div className="relative mx-auto w-full max-w-[340px] transition-[height] duration-500" style={{ height }}>
        {cards.map((c, i) => {
          const isSel = sel === i;
          let top = i * PEEK, scale = 1, z = i;
          if (sel != null) {
            if (isSel) { top = 0; z = 100; }
            else { const k = (i - sel + cards.length) % cards.length; top = CH + 24 + Math.min(k - 1, 5) * 10; scale = 0.92 - Math.min(k - 1, 5) * 0.015; z = 50 - k; }
          }
          return (
            <motion.div key={c.id} className="absolute inset-x-0" style={{ zIndex: z }}
              animate={{ top, scale }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              drag={isSel ? 'x' : false} dragSnapToOrigin dragElastic={0.5}
              onDragEnd={(e, info) => { if (info.offset.x < -60) go(1); else if (info.offset.x > 60) go(-1); }}
              onClick={() => { if (!isSel) { setSel(i); sfx.flip(state); } }}>
              <div className={`coin-face coin-front ${c.cls} relative flex h-[200px] cursor-pointer flex-col justify-between rounded-[20px] p-4 ${c.on ? '' : 'locked-card'}`}>
                <div className="coin-holo" /><div className="coin-shine" />
                <div className="relative flex items-start justify-between">
                  <span className="flex items-center gap-2 text-[15px] font-medium"><Horizon size={20} sun="var(--coin-sun)" line="currentColor" /> {c.name}</span>
                  {main === c.id ? <span className="rounded-full bg-black/15 px-2 py-0.5 text-[11px]">Główna</span> : !c.on && <Lock size={16} />}
                </div>
                <div className="relative flex items-end justify-between">
                  <span className="text-xs opacity-75">{c.on ? c.group : c.how}</span>
                  <span className="coin-emboss text-xs tracking-[0.14em] uppercase opacity-80">{name}</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
      {sel != null && (
        <div className="mx-auto mt-3 flex max-w-[340px] items-center justify-between gap-3">
          <p className="text-[13px] text-sub">{cards[sel].on ? cards[sel].group : `Do zdobycia: ${cards[sel].how}`}</p>
          <div className="flex gap-2">
            <button onClick={() => setSel(null)} className="h-9 rounded-[10px] border border-line bg-card px-3 text-[13px]">Zwiń</button>
            {cards[sel].on && main !== cards[sel].id && (
              <button onClick={() => { mutate((s) => { s.settings.cardSkin = cards[sel].id; }); sfx.coin(state); }} className="h-9 rounded-[10px] bg-ink px-3 text-[13px] text-white">Ustaw jako główną</button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// ===========================================================================
// 7. Evening ritual — drag the sun below the horizon to close the day.
export function CloseDay() {
  const { state, mutate } = useStore();
  const [summary, setSummary] = useState(null);
  const h = new Date().getHours();
  const t = ymd();
  const closed = state.dayClosed === t;
  const show = h >= 17 || /[?&]closeday/.test(location.search);
  if (!show && !summary) return null;

  const close = () => {
    const list = todaysTasks(state);
    const doneN = list.filter((x) => x.completed).length;
    const coins = (state.history || []).find((x) => x.date === todayUTC())?.coins || 0;
    const fm = focusMinutesInRange(state, t, t);
    const hab = state.habits.filter((x) => x.log?.[t]).length;
    let moved = 0;
    const tomorrow = ymd(addDays(new Date(), 1));
    mutate((s) => {
      s.dayClosed = t;
      for (const x of s.tasks) if (!x.completed && x.type === 'oneoff' && x.dueDate && x.dueDate <= t) { x.dueDate = tomorrow; moved++; }
    });
    sfx.dusk(state);
    setSummary({ doneN, total: list.length, coins, fm, hab, habN: state.habits.length, moved });
    window.dispatchEvent(new Event('day-closed'));
  };

  return (
    <>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
        {closed ? (
          <p className="flex items-center gap-2 text-[13px] text-white/55"><Moon size={16} weight="fill" /> Dzień zamknięty · dobranoc</p>
        ) : (
          <>
            <div><p className="text-[13px]">Zamknij dzień</p><p className="text-xs text-white/45">Przeciągnij słońce za horyzont</p></div>
            <div className="relative h-12 w-16 overflow-hidden">
              <motion.div drag="y" dragConstraints={{ top: 0, bottom: 46 }} dragElastic={0.05} dragSnapToOrigin dragMomentum={false}
                onDragEnd={(e, info) => { if (info.offset.y > 26) close(); }}
                whileDrag={{ scale: 1.08 }}
                className="absolute left-1/2 top-1 size-9 -translate-x-1/2 cursor-grab touch-none rounded-full active:cursor-grabbing"
                style={{ background: 'radial-gradient(circle, #fff6cf 0%, #ffd34d 55%, #f0a52a 80%)', boxShadow: '0 0 16px 2px rgb(255 205 70 / 0.5)' }} />
              <div className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-white/70" />
            </div>
          </>
        )}
      </div>
      {createPortal(<AnimatePresence>
        {summary && (
          <motion.div key="dusk" className="fixed inset-0 z-[74] flex cursor-pointer flex-col items-center justify-center overflow-hidden px-6 text-white"
            onClick={() => setSummary(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}>
            <motion.div className="absolute inset-0" initial={{ background: 'linear-gradient(180deg,#ff9a5c 0%,#ff6f8f 45%,#7b6cff 100%)' }}
              animate={{ background: 'linear-gradient(180deg,#05071a 0%,#141a44 55%,#2a2560 100%)' }} transition={{ duration: 2.4, ease: 'easeInOut' }} />
            <motion.div className="absolute left-1/2 size-40 -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle,#fff1d6 0%,#ffb15a 45%,transparent 70%)' }}
              initial={{ top: '30%' }} animate={{ top: '62%', opacity: [1, 1, 0] }} transition={{ duration: 2.2, ease: 'easeIn' }} />
            <div className="absolute inset-x-0 top-[66%] bottom-0 bg-[#05060f]" />
            <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6, duration: 1 }}>
              {Array.from({ length: 50 }, (_, i) => <span key={i} className="sky-star absolute size-px rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 60}%`, animationDelay: `${i % 4}s` }} />)}
            </motion.div>
            <motion.div className="relative text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9, duration: 0.7, ease }}>
              <p className="text-[clamp(2.6rem,9vw,5rem)] leading-none font-light tracking-tight">Dobranoc</p>
              <div className="mx-auto mt-8 grid max-w-sm grid-cols-2 gap-x-8 gap-y-5 text-left">
                {[['Zadania', `${summary.doneN}/${summary.total}`], ['Monety dziś', `+${fmtInt(summary.coins)}`], ['Focus', `${summary.fm} min`], ['Nawyki', `${summary.hab}/${summary.habN}`]].map(([k, v]) => (
                  <div key={k}><p className="text-xs text-white/50">{k}</p><p className="num text-3xl font-light">{v}</p></div>
                ))}
              </div>
              {summary.moved > 0 && <p className="mt-6 text-sm text-white/60">Przeniesiono {summary.moved} {summary.moved === 1 ? 'zadanie' : 'zadania'} na jutro</p>}
              <p className="mt-10 text-[13px] text-white/40">Stuknij, żeby zamknąć</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </>
  );
}

// ===========================================================================
// 8. Flip counter — each digit rolls like a departure board.
function Digit({ d, i }) {
  return (
    <span className="flip-digit relative inline-block overflow-hidden" style={{ height: '1em', width: '0.62em' }}>
      <motion.span className="absolute inset-x-0 top-0 flex flex-col" animate={{ y: `${-d}em` }} transition={{ type: 'spring', stiffness: 120, damping: 18, delay: i * 0.05 }}>
        {Array.from({ length: 10 }, (_, k) => <span key={k} className="block h-[1em] leading-[1em] text-center">{k}</span>)}
      </motion.span>
    </span>
  );
}
export function FlipNumber({ value, className = '' }) {
  const s = fmtInt(Math.round(value));
  let n = 0;
  return (
    <span className={`num inline-flex items-baseline ${className}`} aria-label={s}>
      {[...s].map((ch, i) => (/\d/.test(ch) ? <Digit key={`${s.length}-${i}`} d={+ch} i={n++} /> : <span key={`${s.length}-${i}`} className="inline-block" style={{ width: '0.3em' }}>{ch === ' ' || ch === '\u00a0' ? '' : ch}</span>))}
    </span>
  );
}
