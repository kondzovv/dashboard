import { useEffect, useRef, useState } from 'react';
import { useCoinHit } from './celebrate';
import { motion } from 'motion/react';
import { Coins, Fire, Lightning, Check } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from './Modals';
import { spring } from './ui';
import { CountUp } from './fx';
import {
  todaysTasks, habitsTodayPct, focusMinutesInRange, sumMonth, ymd, weekStart, addDays, levelProgress,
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

  const segs = [
    { label: 'Zadania dziś', pct: tasksPct, cls: 'bg-ink text-white', onClick: () => open('task') },
    { label: 'Nawyki', pct: habitsPct, cls: 'bg-sun text-ink', onClick: () => open('habit') },
    { label: 'Focus w tygodniu', pct: focusPct, cls: 'stripes bg-white/40 text-ink border border-ink/10', onClick: () => open('focus') },
    { label: state.moneyGoal > 0 ? 'Cel kasy' : 'Cel kasy — ustaw', pct: goalPct, cls: 'border border-ink/35 text-ink', onClick: () => open('goal') },
  ];
  // Wider segment = further along, but every segment keeps room for its label.
  const cols = segs.map((s) => `${Math.max(14, s.pct) + 10}fr`).join(' ');

  return (
    <section className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[1fr_auto] lg:gap-12">
      <div className="min-w-0">
        <motion.h1
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={spring}
          className="text-4xl leading-none font-light tracking-tighter md:text-[3.25rem]"
        >
          {greeting()}, {name}
        </motion.h1>
        <div className="mt-6 hidden gap-2 sm:grid" style={{ gridTemplateColumns: cols, transition: 'grid-template-columns .6s cubic-bezier(.16,1,.3,1)' }}>
          {segs.map((s, i) => (
            <button key={s.label} onClick={s.onClick} className="group flex min-w-0 flex-col gap-2 text-left">
              <span className="truncate text-[13px] text-ink/70 group-hover:text-ink">{s.label}</span>
              <motion.span
                initial={{ opacity: 0, scaleX: 0.6 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ ...spring, delay: 0.05 * i }}
                style={{ originX: 0 }}
                className={`relative flex h-10 items-center gap-1.5 overflow-hidden rounded-full px-4 text-[13px] num transition group-active:scale-[0.98] ${s.cls}`}
              >
                <Glint pct={s.pct} />
                <CountUp value={Math.round(s.pct)} format={pctFmt} />
                {s.pct >= 100 && <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}><Check size={12} weight="bold" /></motion.span>}
              </motion.span>
            </button>
          ))}
        </div>
        {/* phones: compact 2x2 */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:hidden">
          {segs.map((s) => (
            <button key={s.label} onClick={s.onClick} className={`relative flex h-12 items-center justify-between overflow-hidden rounded-full px-4 text-[13px] ${s.cls}`}>
              <Glint pct={s.pct} />
              <span className="truncate">{s.label.replace(' — ustaw', '')}</span>
              <span className="num flex items-center gap-1"><CountUp value={Math.round(s.pct)} format={pctFmt} />{s.pct >= 100 && <Check size={12} weight="bold" />}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 sm:justify-start sm:gap-6 lg:gap-10">
        <BigStat target="coin" icon={<Coins size={14} />} value={state.coins} label="Monety" />
        <BigStat target="streak" icon={<Fire size={14} />} value={state.streak || 0} label={state.streak === 1 ? 'Dzień serii' : 'Dni serii'} />
        <BigStat icon={<Lightning size={14} />} value={state.level} label="Level" sub={`${lp.inLevel}/${lp.needed} XP`} />
      </div>
    </section>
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
    <motion.span key={n} aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.75),transparent)]"
      initial={{ left: '-60%' }} animate={{ left: '130%' }} transition={{ duration: 0.9, ease: [0.45, 0, 0.2, 1] }} />
  );
}

function BigStat({ icon, value, label, sub, target }) {
  const ref = useRef(null);
  useCoinHit(target === 'coin' ? ref : NO_REF);
  return (
    <div ref={ref} className="flex origin-bottom-left items-end gap-2.5" {...(target ? { [`data-${target}-target`]: '' } : {})}>
      <div className="mb-1 flex flex-col items-center gap-1">
        <span className="grid size-7 place-items-center rounded-full bg-white/80 text-ink/70">{icon}</span>
      </div>
      <div>
        <div className="num text-[2.6rem] leading-[0.9] font-light sm:text-5xl md:text-6xl"><CountUp value={value} /></div>
        <div className="mt-1 text-xs whitespace-nowrap text-ink/60">{label}{sub && <span className="hidden text-ink/40 sm:inline"> · {sub}</span>}</div>
      </div>
    </div>
  );
}
