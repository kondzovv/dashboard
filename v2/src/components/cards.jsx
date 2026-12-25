import { memo } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Camera, Play, Pause, ArrowCounterClockwise, Plus, Check, Target, ListChecks, SlidersHorizontal, Moon } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from './Modals';
import { useTimer, timer } from '../lib/timer';
import { sfx } from '../lib/sfx';
import { Card, CardHead, IconBtn, Empty, Horizon, spring } from './ui';
import { CountUp, popFrom } from './fx';
import { finishTask } from './celebrate';
import { introDelay } from '../lib/intro';
import { CoinJar, CloseDay } from './wow3';
import {
  fmtInt, fmtShort, fmtMoney, ymd, addDays, weekStart, sumRange, sumMonth, DAY_SHORT, todaysTasks,
  TASK_TYPES, focusMinutesInRange, levelProgress, MONTHS,
} from '../lib/logic';

// ===========================================================================
export function ProfileCard({ delay }) {
  const { state, user } = useStore();
  const { open } = useModals();
  const p = state.profile;
  const name = p.name || user.email.split('@')[0];
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const lp = levelProgress(state);
  return (
    <Card delay={delay} className="relative flex h-full min-h-[300px] flex-col overflow-hidden">
      {p.photo ? (
        <button onClick={() => open('profile')} className="relative h-44 w-full shrink-0 overflow-hidden" aria-label="Edytuj profil">
          <img src={p.photo} alt="" className="size-full object-cover" />
        </button>
      ) : (
        <div className="flex items-start justify-between p-5 pb-0">
          <button onClick={() => open('profile')} aria-label="Edytuj profil"
            className="grid size-16 font-light tracking-tight place-items-center rounded-xl bg-raised text-[2rem] leading-none text-ink transition-colors duration-150 hover:bg-[#e7dfd2]">{initials}</button>
          <IconBtn label="Dodaj zdjęcie" onClick={() => open('profile')}><Camera size={16} /></IconBtn>
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <button onClick={() => open('profile')} className="min-w-0 text-left">
          <p className="truncate text-[17px] font-medium">{name}</p>
          <p className="mt-0.5 truncate text-[13px] text-sub">{p.role || `Najlepsza seria: ${state.bestStreak || 0} dni`}</p>
        </button>
        <div className="mt-auto border-t border-line pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] text-sub">Level <span className="text-ink">{state.level}</span></span>
            <span className="num text-xs text-mute">{fmtInt(lp.inLevel)} / {fmtInt(lp.needed)} XP</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised">
            <motion.div className="h-full rounded-full bg-ink" initial={{ width: 0 }} animate={{ width: `${(lp.inLevel / lp.needed) * 100}%` }} transition={{ ...spring, duration: 0.6 }} />
          </div>
        </div>
      </div>
    </Card>
  );
}

// ===========================================================================
export function MoneyCard({ delay, go }) {
  const { state } = useStore();
  const { open } = useModals();
  const ws = weekStart();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = ymd(addDays(ws, i));
    return { d, v: sumRange(state, d, d), today: d === ymd(), future: d > ymd() };
  });
  const total = days.reduce((a, x) => a + x.v, 0);
  const max = Math.max(1, ...days.map((x) => x.v));
  const today = days.find((x) => x.today);
  return (
    <Card delay={delay} className="flex h-full min-h-[300px] flex-col p-5">
      <CardHead title="Kasa">
        <IconBtn label="Dodaj zarobek" onClick={() => open('earning')}><Plus size={16} /></IconBtn>
        <IconBtn label="Przejdź do Kasy" onClick={() => go('kasa')}><ArrowUpRight size={16} /></IconBtn>
      </CardHead>
      <p className="num mt-4 text-[2rem] leading-none"><CountUp value={total} format={(v) => fmtInt(v)} /> <span className="text-base text-mute">zł</span></p>
      <p className="mt-1.5 text-[13px] text-sub">W tym tygodniu{today?.v ? <> · dziś <span className="text-ink">{fmtMoney(today.v)}</span></> : ''}</p>
      <div className="mt-auto pt-6">
        <div className="relative grid h-28 grid-cols-7 items-end gap-2 border-b border-line">
          {days.map((x, i) => (
            <div key={x.d} className="flex h-full items-end justify-center" title={`${DAY_SHORT[i]}: ${fmtMoney(x.v)}`}>
              {x.v > 0 && (
                <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...spring, delay: 0.1 + i * 0.04 }}
                  style={{ height: `${Math.max(6, (x.v / max) * 100)}%`, originY: 1 }}
                  className={`w-full max-w-4 rounded-t-[4px] ${x.today ? 'bg-sun-deep' : 'bg-ink/80'}`} />
              )}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-2">
          {days.map((x, i) => (
            <span key={x.d} className={`flex flex-col items-center gap-1 num text-[11px] ${x.today ? 'text-ink' : x.future ? 'text-soft' : 'text-mute'}`}>
              {DAY_SHORT[i]}
              {x.today && <Horizon size={12} />}
            </span>
          ))}
        </div>
      </div>
      {total === 0 && <p className="mt-3 text-[13px] text-mute">Brak zarobków w tym tygodniu</p>}
    </Card>
  );
}

// ===========================================================================
const R = 74;
const C = 2 * Math.PI * R;
const TICKS = Array.from({ length: 60 }, (_, i) => i);

const FocusRing = memo(function FocusRing({ pct }) {
  return (
    <svg data-focus-ring viewBox="0 0 200 200" className="size-full -rotate-90">
      {TICKS.map((i) => {
        const a = (i / 60) * Math.PI * 2;
        const r1 = 92, r2 = i % 5 === 0 ? 85 : 88;
        return <line key={i} x1={100 + r1 * Math.cos(a)} y1={100 + r1 * Math.sin(a)} x2={100 + r2 * Math.cos(a)} y2={100 + r2 * Math.sin(a)} stroke="rgb(31 27 22 / 0.2)" strokeWidth="1" />;
      })}
      <circle cx="100" cy="100" r={R} fill="none" stroke="var(--color-raised)" strokeWidth="6" />
      <circle cx="100" cy="100" r={R} fill="none" stroke="var(--color-ink)" strokeWidth="6" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: 'stroke-dashoffset 1s linear' }} />
    </svg>
  );
});

export function FocusCard({ delay }) {
  const t = useTimer();
  const { state } = useStore();
  const { open } = useModals();
  const total = t.duration * 60;
  const pct = total ? (total - t.remaining) / total : 0;
  const mm = String(Math.floor(t.remaining / 60)).padStart(2, '0');
  const ss = String(t.remaining % 60).padStart(2, '0');
  const ws = weekStart();
  const weekMin = focusMinutesInRange(state, ymd(ws), ymd(addDays(ws, 6)));
  const fresh = !t.running && t.remaining === total;
  return (
    <Card delay={delay} className="flex h-full min-h-[300px] flex-col p-5">
      <CardHead title="Focus">
        <div className="flex gap-2">
          <IconBtn label="Tryb nocny" onClick={() => window.dispatchEvent(new Event('focus-night'))}><Moon size={16} /></IconBtn>
          <IconBtn label="Długość sesji" onClick={() => open('focus')}><SlidersHorizontal size={16} /></IconBtn>
        </div>
      </CardHead>
      <div className="relative mx-auto my-3 aspect-square w-full max-w-[184px]">
        <FocusRing pct={pct} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="num text-[2.5rem] leading-none">{mm}:{ss}</span>
          <span className="mt-1.5 text-xs text-mute">{t.running ? 'Skupienie' : fresh ? `Sesja ${t.duration} min` : 'Pauza'}</span>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3">
        <div className="flex gap-2">
          <IconBtn dark label={t.running ? 'Pauza' : 'Start'} onClick={() => { sfx.tick(state); t.running ? timer.pause() : timer.start(); }}>
            {t.running ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}
          </IconBtn>
          {!fresh && <IconBtn label="Od nowa" onClick={() => timer.reset()}><ArrowCounterClockwise size={16} /></IconBtn>}
        </div>
        <span className="text-right text-xs leading-4 text-mute">W tym tygodniu<br /><span className="num text-ink">{Math.floor(weekMin / 60)} h {weekMin % 60} min</span></span>
      </div>
    </Card>
  );
}

// ===========================================================================
export function GoalCard({ delay }) {
  const { state } = useStore();
  const { open } = useModals();
  const goal = state.moneyGoal;
  const earned = sumMonth(state);
  const now = new Date();
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const pace = goal * (now.getDate() / dim);
  const pct = goal ? Math.min(100, (earned / goal) * 100) : 0;
  const pacePct = goal ? Math.min(100, (pace / goal) * 100) : 0;
  const done = goal > 0 && earned >= goal;
  return (
    <Card delay={delay} className="flex items-stretch gap-3 p-5">
      <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between">
        <h2 className="text-[1.05rem] font-medium tracking-tight">Cel miesiąca</h2>
        {goal > 0 && <span className="num flex items-center gap-2 text-[1.75rem] leading-none">{done && <Horizon size={22} />}{Math.round((earned / goal) * 100)}%</span>}
      </div>
      {goal > 0 ? (
        <button onClick={() => open('goal')} className="mt-5 block w-full text-left">
          <div className="relative h-2 rounded-full bg-raised">
            <motion.div className={`absolute inset-y-0 left-0 rounded-full ${done ? 'bg-sun-deep' : 'bg-ink'}`}
              initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ ...spring, duration: 0.7 }} />
            {!done && <span title="Tempo na dziś" className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-sun-deep" style={{ left: `calc(${pacePct}% - 1px)` }} />}
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-3 num text-xs">
            <span className="text-ink">{fmtMoney(earned)}</span>
            <span className="text-mute">z {fmtMoney(goal)}</span>
          </div>
          <p className="mt-2 text-[13px] text-sub">
            {done ? 'Cel zaliczony' : earned >= pace ? `Przed tempem o ${fmtMoney(earned - pace)}` : `Do tempa brakuje ${fmtMoney(pace - earned)}`}
          </p>
        </button>
      ) : (
        <button onClick={() => open('goal')} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-dashed border-ink/20 text-sm text-sub transition-colors duration-150 hover:bg-raised">
          <Target size={16} /> Ustaw cel miesięczny
        </button>
      )}
      </div>
      {goal > 0 && <CoinJar pct={pct} full={done} monthName={MONTHS[now.getMonth()]} sound={state} />}
    </Card>
  );
}

// ===========================================================================
export function TodayTasksCard({ delay = 0, className = '', go }) {
  const { state, mutate, pushToast } = useStore();
  const { open } = useModals();
  const list = todaysTasks(state).sort((a, b) => Number(a.completed) - Number(b.completed));
  const done = list.filter((t) => t.completed).length;
  const cat = (id) => state.categories.find((c) => c.id === id);

  const finish = (task, el) => finishTask({ mutate, state, pushToast }, task, el);

  return (
    <motion.section
      initial={introDelay() ? { opacity: 0, y: 36, scale: 0.96 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={introDelay() ? { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: introDelay() + delay * 1.6 } : { ...spring, delay: Math.min(delay, 0.2) }}
      className={`lg-dark flex flex-col rounded-[var(--radius-card)] bg-ink p-5 text-white shadow-[var(--shadow-card)] ${className}`}
    >
      <div className="flex items-center justify-between">
        <button onClick={() => go?.('zadania')} className="text-[1.05rem] font-medium tracking-tight transition-colors duration-150 hover:text-white/70">Zadania dziś</button>
        <div className="flex items-center gap-3">
          <span className="num text-[2rem] leading-none">{done}<span className="text-white/35">/{list.length}</span></span>
          <button aria-label="Dodaj zadanie" onClick={() => open('task')} className="grid size-9 place-items-center rounded-[10px] bg-white/10 transition-[background-color,transform] duration-150 hover:bg-white/15 active:scale-[0.97]"><Plus size={16} /></button>
        </div>
      </div>
      <div className="thin-scroll -mx-2 mt-4 flex max-h-[392px] flex-col overflow-y-auto px-2 [scrollbar-color:rgb(255_255_255/0.2)_transparent]">
        {list.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="grid size-10 place-items-center rounded-[10px] bg-white/10"><ListChecks size={18} /></span>
            <p className="text-sm">Czysto na dziś</p>
            <button onClick={() => open('task')} className="text-[13px] text-white/60 underline underline-offset-4 hover:text-white">Dodaj zadanie</button>
          </div>
        )}
        {list.map((t, i) => {
          const c = cat(t.categoryId);
          return (
            <motion.div layout key={t.id} transition={spring} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { ...spring, delay: Math.min(0.24, 0.04 * i) } }}
              className="group flex h-14 items-center gap-3 border-b border-white/[0.07] px-2 last:border-0">
              <span className="size-2 shrink-0 rounded-full" style={{ background: c?.color || '#7b7266' }} aria-hidden="true" />
              <button onClick={() => open('task', t)} className="min-w-0 flex-1 text-left">
                <p className={`relative w-fit max-w-full truncate text-sm transition-colors duration-500 ${t.completed ? 'text-white/40' : ''}`}>
                  {t.title}
                  {t.completed && <motion.span aria-hidden="true" className="absolute top-1/2 left-0 h-px w-full origin-left bg-white/50" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.45, ease: [0.65, 0, 0.35, 1] }} />}
                </p>
                <p className="truncate text-xs text-white/45">{[c?.name, t.type !== 'oneoff' && TASK_TYPES[t.type]].filter(Boolean).join(' · ')}</p>
              </button>
              <span className={`num text-xs ${t.completed ? 'text-sun' : 'text-white/40'}`}>+{t.coinReward || 0}</span>
              <button
                aria-label={t.completed ? 'Zrobione' : 'Oznacz jako zrobione'} disabled={t.completed} title={`+${t.coinReward || 0} monet`}
                onClick={(e) => finish(t, e.currentTarget)}
                className={`grid size-7 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.94] ${t.completed ? 'bg-sun text-ink' : 'border border-white/30 hover:bg-white/10'}`}
              >
                {t.completed && <motion.span initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 14 }}><Check size={14} weight="bold" /></motion.span>}
              </button>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-auto"><CloseDay /></div>
    </motion.section>
  );
}
