import { motion } from 'motion/react';
import { Coins, Fire, Lightning } from '@phosphor-icons/react';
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
                className={`flex h-10 items-center rounded-full px-4 text-[13px] num transition group-active:scale-[0.98] ${s.cls}`}
              >
                {Math.round(s.pct)}%
              </motion.span>
            </button>
          ))}
        </div>
        {/* phones: compact 2x2 */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:hidden">
          {segs.map((s) => (
            <button key={s.label} onClick={s.onClick} className={`flex h-12 items-center justify-between rounded-full px-4 text-[13px] ${s.cls}`}>
              <span className="truncate">{s.label.replace(' — ustaw', '')}</span>
              <span className="num">{Math.round(s.pct)}%</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 sm:justify-start sm:gap-6 lg:gap-10">
        <BigStat icon={<Coins size={14} />} value={state.coins} label="Monety" />
        <BigStat icon={<Fire size={14} />} value={state.streak || 0} label={state.streak === 1 ? 'Dzień serii' : 'Dni serii'} />
        <BigStat icon={<Lightning size={14} />} value={state.level} label="Level" sub={`${lp.inLevel}/${lp.needed} XP`} />
      </div>
    </section>
  );
}

function BigStat({ icon, value, label, sub }) {
  return (
    <div className="flex items-end gap-2.5">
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
