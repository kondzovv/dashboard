// Second "wow" pack: the focus island, the weekly summary, the level-up scene
// and pull-to-refresh. All of them read the store; none of them write to it.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, ArrowCounterClockwise, X, ArrowsClockwise, Moon } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useTimer, timer } from '../lib/timer';
import { sfx } from '../lib/sfx';
import { CountUp } from './fx';
import { Horizon } from './ui';
import { fx } from './celebrate';
import { tierFor, nextTier } from './wow';
import {
  ymd, addDays, weekStart, sumRange, focusMinutesInRange, focusReward, fmtInt, habitStreak, MONTHS_GEN,
} from '../lib/logic';

const ease = [0.22, 1, 0.36, 1];
const isoDay = (d) => d.toISOString().slice(0, 10);

// ===========================================================================
// Focus island: a black pill that follows you across pages while a session
// runs. Tap to expand it into a small control centre.
export function FocusIsland() {
  const t = useTimer();
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const total = t.duration * 60;
  const fresh = !t.running && t.remaining === total;
  const pct = total ? (total - t.remaining) / total : 0;
  const mm = String(Math.floor(t.remaining / 60)).padStart(2, '0');
  const ss = String(t.remaining % 60).padStart(2, '0');
  useEffect(() => { if (fresh) setOpen(false); }, [fresh]);
  const R = 8, C = 2 * Math.PI * R;
  const toggle = (e) => { e.stopPropagation(); sfx.tick(state); t.running ? timer.pause() : timer.start(); };

  return (
    <AnimatePresence>
      {!fresh && (
        <motion.div key="island" className="pointer-events-none fixed inset-x-0 z-[55] flex justify-center top-[max(0.6rem,env(safe-area-inset-top))] sm:top-auto sm:bottom-6"
          initial={{ opacity: 0, y: -20, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.6 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
          <motion.div layout onClick={() => { sfx.tick(state); setOpen((o) => !o); }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            role="button" tabIndex={0} aria-label="Sesja focus" aria-expanded={open}
            className="island pointer-events-auto cursor-pointer overflow-hidden"
            style={{ borderRadius: open ? 32 : 999 }}>
            {!open ? (
              <motion.div layout="position" className="flex h-9 items-center gap-2.5 pr-4 pl-2">
                <svg width="22" height="22" viewBox="0 0 22 22" className="-rotate-90">
                  <circle cx="11" cy="11" r={R} fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="3" />
                  <circle cx="11" cy="11" r={R} fill="none" stroke="var(--color-sun)" strokeWidth="3" strokeLinecap="round"
                    strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: 'stroke-dashoffset 1s linear' }} />
                </svg>
                <span className="num text-[15px] font-medium">{mm}:{ss}</span>
                {!t.running && <Pause size={14} weight="fill" className="text-white/60" />}
              </motion.div>
            ) : (
              <motion.div layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.1 } }}
                className="w-[min(88vw,340px)] p-5">
                <div className="flex items-center justify-between text-[13px] text-white/60">
                  <span className="flex items-center gap-2"><Horizon size={16} sun="var(--color-sun)" line="#fff" /> Focus · {t.duration} min</span>
                  <span>{t.running ? 'Skupienie' : 'Pauza'}</span>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <span className="num text-[3.2rem] leading-none font-light tracking-tight">{mm}:{ss}</span>
                  <div className="flex gap-2 pb-1">
                    <button aria-label="Tryb nocny" onClick={(e) => { e.stopPropagation(); setOpen(false); window.dispatchEvent(new Event('focus-night')); }} className="grid size-11 place-items-center rounded-full bg-white/12 transition-colors hover:bg-white/20"><Moon size={18} /></button>
                    <button aria-label="Od nowa" onClick={(e) => { e.stopPropagation(); timer.reset(); }} className="grid size-11 place-items-center rounded-full bg-white/12 transition-colors hover:bg-white/20"><ArrowCounterClockwise size={18} /></button>
                    <button aria-label={t.running ? 'Pauza' : 'Start'} onClick={toggle} className="grid size-11 place-items-center rounded-full bg-sun text-ink transition-transform active:scale-95">
                      {t.running ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
                    </button>
                  </div>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-sun" style={{ width: `${pct * 100}%`, transition: 'width 1s linear' }} />
                </div>
                <p className="mt-2 text-xs text-white/50">Za całą sesję: +{focusReward(t.duration)} monet i XP</p>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ===========================================================================
// Level-up scene: the card turns over in its (possibly new) material.
export function LevelUp() {
  const { state } = useStore();
  const [lvl, setLvl] = useState(null);
  const prev = useRef(state.level);
  useEffect(() => {
    if (state.level > prev.current) {
      const l = state.level;
      setTimeout(() => { setLvl({ level: l, from: prev.current }); fx.confetti(1.3); }, 700);
    }
    prev.current = state.level;
  }, [state.level]);
  useEffect(() => {
    const f = (e) => setLvl({ level: e.detail, from: e.detail - 1 });
    window.addEventListener('levelup-demo', f);
    return () => window.removeEventListener('levelup-demo', f);
  }, []);
  useEffect(() => { if (!lvl) return; const t = setTimeout(() => setLvl(null), 5200); return () => clearTimeout(t); }, [lvl]);

  const tier = lvl && tierFor(lvl.level);
  const newTier = lvl && tierFor(lvl.from).id !== tier.id;
  const nxt = lvl && nextTier(lvl.level);
  const name = (state.profile?.name || '').split(' ')[0];
  return (
    <AnimatePresence>
      {lvl && (
        <motion.div key="lvl" className="fixed inset-0 z-[70] flex cursor-pointer flex-col items-center justify-center bg-[rgb(8_8_14/0.72)] px-6 text-white backdrop-blur-xl"
          onClick={() => setLvl(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
          <motion.div className="pointer-events-none absolute size-[70vmin] rounded-full bg-sun/30 blur-[100px]"
            initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease }} />
          <div style={{ perspective: 1000 }}>
            <motion.div className={`coin-face coin-front tier-${tier.id} relative flex aspect-[1.586] w-[min(80vw,320px)] flex-col justify-between rounded-[22px] p-5`}
              initial={{ rotateY: -200, scale: 0.5, y: 40 }} animate={{ rotateY: 0, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 70, damping: 13, delay: 0.15 }}
              style={{ backfaceVisibility: 'visible' }}>
              <div className="coin-holo" /><div className="coin-shine" />
              <div className="relative flex items-start justify-between">
                <span className="flex items-center gap-2 text-[15px] font-medium"><Horizon size={22} sun="var(--coin-sun)" line="currentColor" /> Pulpit</span>
                <span className="text-xs">Karta {tier.name.toLowerCase()}</span>
              </div>
              <div className="relative flex items-end justify-between">
                <div><p className="text-xs opacity-70">Level</p><p className="num coin-emboss text-[3rem] leading-none font-light">{lvl.level}</p></div>
                <p className="coin-emboss text-xs tracking-[0.14em] uppercase opacity-80">{name}</p>
              </div>
            </motion.div>
          </div>
          <motion.h2 className="relative mt-10 text-center text-[clamp(2.2rem,7vw,4rem)] leading-none font-light tracking-tight"
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.6, ease }}>
            {newTier ? `Nowa karta: ${tier.name.toLowerCase()}` : `Level ${lvl.level}`}
          </motion.h2>
          <motion.p className="relative mt-3 text-center text-[15px] text-white/65"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
            {newTier ? `Awans na level ${lvl.level}` : nxt ? `Do karty ${nxt.name.toLowerCase().slice(0, -1)}ej: jeszcze ${nxt.from - lvl.level} ${nxt.from - lvl.level === 1 ? 'level' : 'levele'}` : 'Najwyższa karta zdobyta'}
          </motion.p>
          <motion.p className="relative mt-10 text-[13px] text-white/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>Stuknij, żeby zamknąć</motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ===========================================================================
// Weekly summary, story style. Opens by itself on Sunday evening / Monday,
// once per week, or from the Statistics page.
const DAY_FULL = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];

function weekData(state) {
  const now = new Date();
  const thisMon = weekStart(now);
  const sundayEvening = now.getDay() === 0;
  const mon = sundayEvening ? thisMon : addDays(thisMon, -7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const from = ymd(days[0]), to = ymd(days[6]);
  const coinsBy = days.map((d) => ({ d, c: state.history.find((h) => h.date === isoDay(d) || h.date === ymd(d))?.coins || 0 }));
  const coins = coinsBy.reduce((a, x) => a + x.c, 0);
  const best = coinsBy.reduce((a, x) => (x.c > a.c ? x : a), { c: 0 });
  const money = sumRange(state, from, to);
  const prevMoney = sumRange(state, ymd(addDays(mon, -7)), ymd(addDays(mon, -1)));
  const focus = focusMinutesInRange(state, from, to);
  const sessions = (state.focusSessions || []).filter((f) => f.date >= from && f.date <= to).length;
  const habitSlots = state.habits.length * 7;
  const habitDone = state.habits.reduce((a, h) => a + days.filter((d) => h.log?.[ymd(d)]).length, 0);
  const topHabit = [...state.habits].sort((a, b) => habitStreak(b) - habitStreak(a))[0];
  const range = `${days[0].getDate()}${days[0].getMonth() !== days[6].getMonth() ? ` ${MONTHS_GEN[days[0].getMonth()]}` : ''} – ${days[6].getDate()} ${MONTHS_GEN[days[6].getMonth()]}`;
  return { key: from, range, coins, best, money, prevMoney, focus, sessions, habitPct: habitSlots ? Math.round((habitDone / habitSlots) * 100) : 0, habitDone, topHabit };
}

export function Wrapped() {
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const w = open ? weekData(state) : null;

  useEffect(() => {
    const f = () => { setI(0); setOpen(true); };
    window.addEventListener('wrapped', f);
    const now = new Date();
    const due = (now.getDay() === 0 && now.getHours() >= 18) || now.getDay() === 1 || /[?&]wrapped/.test(location.search);
    const key = `pulpit-wrapped-${weekData(state).key}`;
    let t;
    if (due && (!localStorage.getItem(key) || /[?&]wrapped/.test(location.search))) {
      t = setTimeout(() => { localStorage.setItem(key, '1'); f(); }, 2600);
    }
    return () => { window.removeEventListener('wrapped', f); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slides = w ? [
    { bg: 0, k: 'Twój tydzień', big: w.range, sub: 'Podsumowanie siedmiu dni na Pulpicie', small: true },
    { bg: 1, k: 'Zdobyte monety', big: w.coins, unit: 'monet', sub: w.best.c ? `Najlepszy dzień: ${DAY_FULL[w.best.d.getDay()]}, +${fmtInt(w.best.c)}` : 'Ten tydzień był spokojny' },
    { bg: 2, k: 'Zarobione', big: w.money, unit: 'zł', sub: w.prevMoney ? `${w.money >= w.prevMoney ? '+' : '−'}${Math.abs(Math.round(((w.money - w.prevMoney) / w.prevMoney) * 100))}% względem poprzedniego tygodnia` : 'Pierwszy tydzień z zarobkami' },
    { bg: 3, k: 'Skupienie', big: Math.round((w.focus / 60) * 10) / 10, unit: 'h', fmt: (v) => v.toFixed(1).replace('.', ','), sub: `${w.sessions} ${w.sessions === 1 ? 'sesja' : w.sessions < 5 && w.sessions > 1 ? 'sesje' : 'sesji'} · ${w.focus} min` },
    { bg: 4, k: 'Nawyki', big: w.habitPct, unit: '%', sub: w.topHabit ? `${w.habitDone} odhaczeń · najdłuższa seria: ${w.topHabit.name}` : 'Dodaj nawyk, żeby go śledzić' },
    { bg: 5, k: 'Stan na dziś', big: state.level, unit: 'level', sub: `Seria ${state.streak || 0} dni · ${fmtInt(state.coins)} monet · karta ${tierFor(state.level).name.toLowerCase()}` },
  ] : [];

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => (i < slides.length - 1 ? setI(i + 1) : setOpen(false)), 4800);
    return () => clearTimeout(t);
  }, [open, i, slides.length]);

  const s = slides[i];
  return (
    <AnimatePresence>
      {open && s && (
        <motion.div key="wr" className="fixed inset-0 z-[75] overflow-hidden text-white" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.45, ease }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={i} className={`wr-bg-${s.bg} absolute inset-0`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} />
          </AnimatePresence>
          <div className="absolute inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex gap-1.5 px-4">
            {slides.map((_, k) => (
              <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                <motion.span className="block h-full bg-white" initial={{ width: k < i ? '100%' : '0%' }} animate={{ width: k < i ? '100%' : k === i ? '100%' : '0%' }}
                  transition={k === i ? { duration: 4.8, ease: 'linear' } : { duration: 0 }} key={`${k}-${i}`} />
              </span>
            ))}
          </div>
          <button aria-label="Zamknij" onClick={() => setOpen(false)} className="absolute top-[max(1.75rem,calc(env(safe-area-inset-top)+1rem))] right-4 z-20 grid size-10 place-items-center rounded-full bg-white/15 backdrop-blur"><X size={18} /></button>
          <div className="absolute inset-0 z-10 grid grid-cols-[1fr_2fr]">
            <button aria-label="Wstecz" onClick={() => setI(Math.max(0, i - 1))} />
            <button aria-label="Dalej" onClick={() => (i < slides.length - 1 ? setI(i + 1) : setOpen(false))} />
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={i} className="pointer-events-none relative flex h-full flex-col justify-center px-8 sm:px-[12vw]"
              initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.5, ease }}>
              <p className="text-lg text-white/70">{s.k}</p>
              {s.small ? (
                <p className="mt-3 text-[clamp(3rem,11vw,7rem)] leading-[0.95] font-light tracking-tighter">{s.big}</p>
              ) : (
                <p className="mt-3 flex items-baseline gap-3 leading-none">
                  <span className="num text-[clamp(5rem,22vw,13rem)] font-light tracking-tighter"><CountUp value={s.big} format={s.fmt || fmtInt} /></span>
                  <span className="text-2xl text-white/70">{s.unit}</span>
                </p>
              )}
              <motion.p className="mt-6 max-w-md text-lg text-white/80" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>{s.sub}</motion.p>
              {i === 0 && <Horizon size={72} sun="var(--color-sun)" line="#fff" className="mt-12" />}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ===========================================================================
// Pull to refresh (phones): the sun rises out of the top edge as you pull;
// let go past the line and the app reloads (also picks up a new version).
export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const st = useRef(null);
  useEffect(() => {
    const MAX = 110, AT = 80;
    const start = (e) => {
      if (window.scrollY > 0 || busy || e.touches.length !== 1) return;
      if (e.target.closest?.('[aria-modal], .thin-scroll, .intro, input, textarea')) return;
      st.current = e.touches[0].clientY;
    };
    const move = (e) => {
      if (st.current == null) return;
      const d = e.touches[0].clientY - st.current;
      if (d <= 0 || window.scrollY > 0) { setPull(0); return; }
      setPull(Math.min(MAX, d * 0.5));
    };
    const end = () => {
      if (st.current == null) return;
      st.current = null;
      setPull((p) => {
        if (p >= AT) { setBusy(true); sfx.tick(); setTimeout(() => location.reload(), 700); return AT; }
        return 0;
      });
    };
    window.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', end, { passive: true });
    return () => { window.removeEventListener('touchstart', start); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', end); };
  }, [busy]);
  const p = Math.min(1, pull / 80);
  if (!pull && !busy) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-[60] flex justify-center" aria-hidden="true">
      <div className="relative mt-2 h-14 w-24 overflow-hidden">
        <div className="ptr-sun absolute left-1/2 size-12 -translate-x-1/2 rounded-full"
          style={{ top: `${56 - p * 44}px`, transition: busy ? 'top .3s' : 'none', animation: busy ? 'twinkle 0.9s ease-in-out infinite' : 'none' }} />
        <div className="absolute inset-x-1 bottom-0 h-[3px] rounded-full bg-ink" style={{ transform: `scaleX(${0.3 + p * 0.7})` }} />
      </div>
      {busy && <ArrowsClockwise className="sr-only" />}
    </div>
  );
}
