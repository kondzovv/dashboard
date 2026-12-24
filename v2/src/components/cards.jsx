import { memo } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Camera, Play, Pause, ArrowCounterClockwise, Plus, Check, Target, ListChecks } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from './Modals';
import { useTimer, timer } from '../lib/timer';
import { sfx } from '../lib/sfx';
import { Card, CardHead, IconBtn, Empty, spring } from './ui';
import { CountUp, popFrom } from './fx';
import { finishTask } from './celebrate';
import {
  fmtInt, fmtShort, fmtMoney, ymd, addDays, weekStart, sumRange, sumMonth, DAY_SHORT, todaysTasks,
  TASK_TYPES, focusMinutesInRange,
} from '../lib/logic';

// ===========================================================================
export function ProfileCard({ delay }) {
  const { state, user } = useStore();
  const { open } = useModals();
  const p = state.profile;
  const name = p.name || user.email.split('@')[0];
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <Card delay={delay} className="relative h-full min-h-[300px] overflow-hidden !border-0 p-0">
      {p.photo ? (
        <img src={p.photo} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_20%_10%,#f7e6a6_0%,#e9cf7a_40%,#b89a52_100%)]">
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[60%] text-[7rem] leading-none font-light tracking-tighter text-white/80">{initials}</span>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[rgb(40_32_14/0.75)] via-[rgb(40_32_14/0.25)] to-transparent" />
      <IconBtn label="Edytuj profil" onClick={() => open('profile')} className="absolute top-4 right-4 !bg-white/70 backdrop-blur">
        <Camera size={16} />
      </IconBtn>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
        <button onClick={() => open('profile')} className="min-w-0 text-left">
          <p className="truncate text-lg font-medium tracking-tight">{name}</p>
          <p className="truncate text-[13px] text-white/75">{p.role || `Level ${state.level} · najlepsza seria ${state.bestStreak || 0} dni`}</p>
        </button>
        <span className="shrink-0 rounded-full border border-white/50 bg-white/10 px-3.5 py-1.5 text-sm backdrop-blur num">
          <CountUp value={state.coins} /> mon.
        </span>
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
    return { d, v: sumRange(state, d, d), today: d === ymd() };
  });
  const total = days.reduce((a, x) => a + x.v, 0);
  const max = Math.max(1, ...days.map((x) => x.v));
  return (
    <Card delay={delay} className="flex h-full min-h-[300px] flex-col p-5">
      <CardHead title="Kasa">
        <IconBtn label="Dodaj zarobek" onClick={() => open('earning')}><Plus size={16} /></IconBtn>
        <IconBtn label="Przejdź do Kasy" onClick={() => go('kasa')}><ArrowUpRight size={16} /></IconBtn>
      </CardHead>
      <div className="mt-3 flex items-end gap-2">
        <span className="num text-[2.6rem] leading-none font-light"><CountUp value={total} format={(v) => fmtInt(v)} /></span>
        <span className="mb-1 text-[11px] leading-tight text-mute">zł<br />w tym tygodniu</span>
      </div>
      <div className="mt-auto grid grid-cols-7 items-end gap-1 pt-4">
        {days.map((x, i) => {
          const h = x.v > 0 ? 18 + (x.v / max) * 82 : 0;
          return (
            <div key={x.d} className="flex flex-col items-center gap-2">
              <div className="relative flex h-32 w-full justify-center">
                {/* dotted rail */}
                <span className="absolute inset-y-0 w-px bg-[repeating-linear-gradient(to_bottom,rgb(30_30_28/0.16)_0_2px,transparent_2px_6px)]" />
                {x.v > 0 && (
                  <motion.span
                    initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...spring, delay: 0.15 + i * 0.04 }}
                    style={{ height: `${h}%`, originY: 1 }}
                    className={`absolute bottom-0 w-[7px] rounded-full ${x.today ? 'bg-sun' : 'bg-ink'}`}
                  >
                    <span className={`absolute -top-1 left-1/2 size-[9px] -translate-x-1/2 rounded-full ring-2 ring-white ${x.today ? 'bg-sun' : 'bg-ink'}`} />
                  </motion.span>
                )}
                {x.today && x.v > 0 && (
                  <span className="absolute z-[1] -translate-y-full rounded-full bg-sun px-2 py-0.5 text-[10px] font-medium whitespace-nowrap num" style={{ bottom: `calc(${h}% + 10px)` }}>
                    {fmtShort(x.v)} zł
                  </span>
                )}
              </div>
              <span className={`text-[11px] ${x.today ? 'font-medium text-ink' : 'text-mute'}`}>{DAY_SHORT[i][0]}</span>
            </div>
          );
        })}
      </div>
      {total === 0 && <p className="mt-2 text-center text-xs text-mute">Brak zarobków w tym tygodniu — dodaj pierwszy przyciskiem +</p>}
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
        const r1 = 90, r2 = i % 5 === 0 ? 84 : 86;
        return <line key={i} x1={100 + r1 * Math.cos(a)} y1={100 + r1 * Math.sin(a)} x2={100 + r2 * Math.cos(a)} y2={100 + r2 * Math.sin(a)} stroke="rgb(30 30 28 / 0.18)" strokeWidth="1" />;
      })}
      <circle cx="100" cy="100" r={R} fill="none" stroke="rgb(30 30 28 / 0.06)" strokeWidth="14" />
      <circle cx="100" cy="100" r={R} fill="none" stroke="var(--color-sun)" strokeWidth="14" strokeLinecap="round"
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
        <IconBtn label="Długość sesji" onClick={() => open('focus')}><ArrowUpRight size={16} /></IconBtn>
      </CardHead>
      <div className="relative mx-auto my-2 aspect-square w-full max-w-[190px]">
        <FocusRing pct={pct} />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="num text-[2.3rem] leading-none font-light">{mm}:{ss}</span>
          <span className="mt-1 text-[11px] text-mute">{t.running ? 'Skupienie' : fresh ? `Sesja ${t.duration} min` : 'Pauza'}</span>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between">
        <div className="flex gap-1.5">
          <IconBtn label={t.running ? 'Pauza' : 'Start'} onClick={() => { sfx.tick(state); t.running ? timer.pause() : timer.start(); }}>
            {t.running ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}
          </IconBtn>
          {!fresh && <IconBtn label="Od nowa" onClick={() => timer.reset()}><ArrowCounterClockwise size={15} /></IconBtn>}
        </div>
        <span className="rounded-full bg-ink px-3.5 py-2 text-xs text-white num">{Math.floor(weekMin / 60)} h {weekMin % 60} min · tydz.</span>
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
  const behind = Math.max(0, pacePct - pct);
  const rest = Math.max(0, 100 - pct - behind);
  const segs = [
    { w: pct, label: fmtShort(earned), cls: 'bg-sun', text: 'Zarobione' },
    { w: behind, label: behind > 0 ? fmtShort(pace - earned) : '', cls: 'bg-ink', text: '' },
    { w: rest, label: fmtShort(Math.max(0, goal - Math.max(earned, pace))), cls: 'bg-ink/15', text: '' },
  ].filter((s) => s.w > 0.5);

  return (
    <Card delay={delay} className="p-5">
      <div className="flex items-start justify-between">
        <h2 className="text-[1.05rem] font-medium tracking-tight">Cel miesiąca</h2>
        {goal > 0 && <span className="num text-[2rem] leading-none font-light">{Math.round((earned / goal) * 100)}%</span>}
      </div>
      {goal > 0 ? (
        <button onClick={() => open('goal')} className="mt-4 block w-full text-left">
          <div className="flex gap-1">
            {segs.map((s, i) => (
              <div key={i} style={{ flexGrow: s.w, flexBasis: 0 }} className="flex min-w-[28px] flex-col gap-1.5">
                <span className="border-l border-ink/30 pl-1.5 text-[11px] leading-none text-ink/70 num">{s.label}</span>
                <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ ...spring, delay: 0.2 + i * 0.08 }} style={{ originX: 0 }}
                  className={`flex h-9 items-center rounded-xl px-2.5 text-xs ${s.cls}`}>{s.text && s.w > 22 ? s.text : ''}</motion.span>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-mute">
            {earned >= goal ? `Cel ${fmtMoney(goal)} zaliczony` : behind > 0 ? `Do tempa brakuje ${fmtMoney(pace - earned)} · cel ${fmtMoney(goal)}` : `Przed tempem · cel ${fmtMoney(goal)}`}
          </p>
        </button>
      ) : (
        <button onClick={() => open('goal')} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/25 text-sm text-ink/70 transition hover:bg-white/60">
          <Target size={16} /> Ustaw cel miesięczny
        </button>
      )}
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
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay }}
      className={`flex flex-col rounded-[var(--radius-card)] bg-ink p-5 text-white shadow-[var(--shadow-pop)] ${className}`}
    >
      <div className="flex items-center justify-between">
        <button onClick={() => go?.('zadania')} className="text-[1.05rem] font-medium tracking-tight hover:text-white/80">Zadania dziś</button>
        <div className="flex items-center gap-3">
          <span className="num text-[2rem] leading-none font-light">{done}/{list.length}</span>
          <button aria-label="Dodaj zadanie" onClick={() => open('task')} className="grid size-9 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-95"><Plus size={16} /></button>
        </div>
      </div>
      <div className="thin-scroll -mx-2 mt-4 flex max-h-[380px] flex-col gap-1 overflow-y-auto px-2 [scrollbar-color:rgb(255_255_255/0.2)_transparent]">
        {list.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="grid size-11 place-items-center rounded-full bg-white/10"><ListChecks size={20} /></span>
            <p className="text-sm">Czysto na dziś</p>
            <button onClick={() => open('task')} className="text-xs text-white/60 underline underline-offset-4 hover:text-white">Dodaj zadanie</button>
          </div>
        )}
        {list.map((t, i) => {
          const c = cat(t.categoryId);
          return (
            <motion.div layout key={t.id} transition={spring} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0, transition: { ...spring, delay: delay + 0.04 * i } }}
              className="group flex items-center gap-3 rounded-2xl px-1.5 py-2 transition hover:bg-white/[0.04]">
              <button onClick={() => open('task', t)} className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.08]" aria-label="Edytuj">
                <span className="size-2.5 rounded-full" style={{ background: c?.color || '#8b887f' }} />
              </button>
              <button onClick={() => open('task', t)} className="min-w-0 flex-1 text-left">
                <p className={`relative w-fit max-w-full truncate text-sm transition-colors duration-500 ${t.completed ? 'text-white/40' : ''}`}>
                  {t.title}
                  {t.completed && <motion.span aria-hidden="true" className="absolute top-1/2 left-0 h-px w-full origin-left bg-white/50" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.45, ease: [0.65, 0, 0.35, 1] }} />}
                </p>
                <p className="truncate text-[11px] text-white/45">{[c?.name, t.type !== 'oneoff' && TASK_TYPES[t.type], `+${t.coinReward || 0}`].filter(Boolean).join(' · ')}</p>
              </button>
              <button
                aria-label={t.completed ? 'Zrobione' : 'Oznacz jako zrobione'} disabled={t.completed}
                onClick={(e) => finish(t, e.currentTarget)}
                className={`grid size-7 shrink-0 place-items-center rounded-full transition active:scale-90 ${t.completed ? 'bg-sun text-ink' : 'border border-white/25 hover:bg-white/15'}`}
              >
                {t.completed && <motion.span initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 14 }}><Check size={14} weight="bold" /></motion.span>}
              </button>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}
