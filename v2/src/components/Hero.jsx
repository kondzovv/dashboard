import { useEffect, useRef, useState } from 'react';
import { useCoinHit } from './celebrate';
import { motion } from 'motion/react';
import { useStore } from '../lib/store';
import { useModals } from './Modals';
import { spring, Horizon } from './ui';
import { CountUp } from './fx';
import { CoinCard } from './wow';
import { activeCardCls } from './wow3';
import {
  todaysTasks, habitsTodayPct, focusMinutesInRange, sumMonth, ymd, weekStart, addDays, levelProgress, MONTHS_GEN, fmtInt,
} from '../lib/logic';

const FOCUS_WEEK_TARGET = 600; // minutes; 10 h of deep work a week reads as "100%"

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Dobranoc';
  if (h < 12) return 'Dzień dobry';
  if (h < 18) return 'Cześć';
  return 'Dobry wieczór';
}

export default function Hero() {
  const { state, user } = useStore();
  const { open } = useModals();
  const name = state.profile.name || user.email.split('@')[0];

  const tt = todaysTasks(state);
  const tasksPct = tt.length ? (tt.filter((t) => t.completed).length / tt.length) * 100 : 0;
  const habitsPct = habitsTodayPct(state);
  const ws = weekStart();
  const focusPct = Math.min(100, (focusMinutesInRange(state, ymd(ws), ymd(addDays(ws, 6))) / FOCUS_WEEK_TARGET) * 100);
  const goalPct = state.moneyGoal > 0 ? Math.min(100, (sumMonth(state) / state.moneyGoal) * 100) : 0;
  const lp = levelProgress(state);
  const coinRef = useRef(null);
  useCoinHit(coinRef);

  const segs = [
    { label: 'Zadania dziś', pct: tasksPct, onClick: () => open('task') },
    { label: 'Nawyki', pct: habitsPct, onClick: () => open('habit') },
    { label: 'Focus w tygodniu', pct: focusPct, onClick: () => open('focus') },
    { label: state.moneyGoal > 0 ? 'Cel miesiąca' : 'Ustaw cel miesiąca', pct: goalPct, onClick: () => open('goal') },
  ];
  const now = new Date();
  const dateLine = `${DAYS_FULL[now.getDay()]}, ${now.getDate()} ${MONTHS_GEN[now.getMonth()]}`;

  return (
    <section className="on-sky grid grid-cols-1 items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
      <div className="min-w-0">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={spring} className="text-sm text-sub">{dateLine}</motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring}
          className="mt-2 text-[2.6rem] leading-none font-light tracking-tighter md:text-[3.25rem]"
        >
          {greeting()}, {name}
        </motion.h1>
        <div className="mt-8 grid max-w-[760px] grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {segs.map((s) => <Meter key={s.label} {...s} />)}
        </div>
      </div>

      <CoinCard state={state} skin={activeCardCls(state)} coinRef={coinRef} coins={state.coins} streak={state.streak || 0} level={state.level} xp={`${lp.inLevel}/${lp.needed} XP`} name={name}
        stats={[['Zdobyte łącznie', fmtInt(state.totalCoinsEarned || 0)], ['Wydane', fmtInt(state.totalCoinsSpent || 0)], ['Zadania zrobione', fmtInt(state.tasksCompleted || 0)], ['Najlepsza seria', `${state.bestStreak || 0} dni`]]} />
    </section>
  );
}

const DAYS_FULL = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];

/** One progress meter: label, figure, a thin ink track. Full = the sun on the horizon. */
function Meter({ label, pct, onClick }) {
  const full = pct >= 100;
  return (
    <button onClick={onClick} className="group flex min-w-0 flex-col gap-2 text-left">
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[13px] text-sub transition-colors duration-150 group-hover:text-ink">{label}</span>
        <span className="flex items-center gap-1 num text-xs text-ink">
          {full && <Horizon size={14} />}
          <CountUp value={Math.round(pct)} format={pctFmt} />
        </span>
      </span>
      <span className="relative h-1.5 overflow-hidden rounded-full bg-raised">
        <motion.span className={`absolute inset-y-0 left-0 rounded-full ${full ? 'bg-sun-deep' : 'bg-ink'}`}
          initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
        <Glint pct={pct} />
      </span>
    </button>
  );
}

const NO_REF = { current: null };
const pctFmt = (v) => `${Math.round(v)}%`;

/** A light sweep across a progress pill whenever its value goes up. */
function Glint({ pct }) {
  const prev = useRef(pct);
  const [n, setN] = useState(0);
  useEffect(() => { if (pct > prev.current + 0.5) setN((x) => x + 1); prev.current = pct; }, [pct]);
  if (!n) return null;
  return (
    <motion.span key={n} aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(243_207_82/0.9),transparent)]"
      initial={{ left: '-60%' }} animate={{ left: '130%' }} transition={{ duration: 0.9, ease: [0.45, 0, 0.2, 1] }} />
  );
}

function BigStat({ value, label, sub, target }) {
  const ref = useRef(null);
  useCoinHit(target === 'coin' ? ref : NO_REF);
  return (
    <div ref={ref} className="flex origin-bottom-left flex-col-reverse gap-1" {...(target ? { [`data-${target}-target`]: '' } : {})}>
      <dd className="num text-[2.5rem] leading-none sm:text-5xl md:text-[3.5rem]"><CountUp value={value} /></dd>
      <dt className="text-[13px] whitespace-nowrap text-sub">{label}{sub && <span className="hidden num text-xs text-mute sm:inline"> · {sub}</span>}</dt>
    </div>
  );
}
