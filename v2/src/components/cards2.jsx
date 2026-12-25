import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CaretDown, Plus, Check, CaretLeft, CaretRight, Lock, ShoppingBag, Repeat } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from './Modals';
import { sfx } from '../lib/sfx';
import { Card, Horizon, spring } from './ui';
import { popFrom } from './fx';
import { finishTask, fx } from './celebrate';
import { ymd, addDays, weekStart, habitStreak, ACHIEVEMENTS, fmtInt, MONTHS, MONTHS_GEN, DAY_SHORT, eventsInRange, layoutDay } from '../lib/logic';

// ===========================================================================
export function buyItem(state, mutate, pushToast, item, el) {
  if (state.coins < item.price) {
    sfx.error(state);
    pushToast('Za mało monet', `Brakuje ${fmtInt(item.price - state.coins)}`, 'error');
    return;
  }
  mutate((s) => {
    const it = s.shopItems.find((i) => i.id === item.id);
    s.coins -= it.price; s.totalCoinsSpent += it.price; it.ownedCount = (it.ownedCount || 0) + 1;
  });
  popFrom(el, `-${item.price}`);
  fx.burst(el);
  sfx.cash(state);
  if (item.price >= 500) fx.confetti(0.5);
  pushToast(`Kupiono: ${item.name}`, `-${fmtInt(item.price)} monet`, 'gold');
}

const HABIT_MILESTONES = [7, 14, 21, 30, 50, 100, 365];

export function toggleHabit(mutate, state, id, date = ymd(), el = null) {
  const res = mutate((s) => {
    const h = s.habits.find((x) => x.id === id);
    h.log = h.log || {};
    if (h.log[date]) { delete h.log[date]; return { on: false }; }
    h.log[date] = true;
    return { on: true, name: h.name, streak: habitStreak(h), all: s.habits.length > 1 && s.habits.every((x) => x.log?.[date]) };
  });
  if (!res?.on) { sfx.habit(state, false); return; }
  window.dispatchEvent(new CustomEvent('habit-water', { detail: id }));
  fx.burst(el);
  sfx.habit(state, true);
  if (res.streak > 1) sfx.combo(state, Math.min(6, res.streak));
  if (date !== ymd()) return;
  if (HABIT_MILESTONES.includes(res.streak)) {
    setTimeout(() => { sfx.done(state); fx.sunrise({ kind: 'habit', title: `${res.streak} dni z rzędu`, sub: res.name, big: res.streak, from: res.streak - 1 }); }, 450);
  } else if (res.all) {
    setTimeout(() => { sfx.big(state); fx.confetti(0.7); }, 300);
  }
}

export function SideAccordion({ delay, go }) {
  const { state, mutate, pushToast } = useStore();
  const { open } = useModals();
  const [sec, setSec] = useState('habits');
  const t = ymd();
  const doneHabits = state.habits.filter((h) => h.log?.[t]).length;
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]);
  const recent = [...unlocked].sort((a, b) => (state.achievements[b.id].unlockedAt || '').localeCompare(state.achievements[a.id].unlockedAt || '')).slice(0, 3);
  const nextAch = ACHIEVEMENTS.find((a) => !state.achievements[a.id]);
  const shop = [...state.shopItems].sort((a, b) => a.price - b.price).slice(0, 3);

  const sections = [
    {
      id: 'habits', title: 'Nawyki', meta: state.habits.length ? `${doneHabits}/${state.habits.length}` : '',
      body: (
        <div className="flex flex-col">
          {state.habits.map((h) => {
            const on = !!h.log?.[t];
            const st = habitStreak(h);
            return (
              <div key={h.id} className="flex h-11 items-center gap-3">
                <button onClick={(e) => toggleHabit(mutate, state, h.id, ymd(), e.currentTarget)} aria-label={on ? 'Odznacz' : 'Odhacz'}
                  className={`grid size-7 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.94] ${on ? 'bg-sun' : 'border border-ink/20 hover:bg-raised'}`}>
                  {on && <Check size={14} weight="bold" />}
                </button>
                <button onClick={() => open('habit', h)} className={`min-w-0 flex-1 truncate text-left text-sm transition-colors duration-150 ${on ? 'text-mute' : ''}`}>{h.name}</button>
                <div className="flex gap-1" aria-hidden>
                  {Array.from({ length: 7 }, (_, i) => ymd(addDays(new Date(), i - 6))).map((d) => (
                    <span key={d} className={`size-1.5 rounded-full ${h.log?.[d] ? 'bg-ink' : 'bg-raised'}`} />
                  ))}
                </div>
                <span title="Seria" className="w-8 text-right num text-xs text-mute">{st > 0 ? `${st} d` : ''}</span>
              </div>
            );
          })}
          <button onClick={() => open('habit')} className="mt-2 flex h-9 items-center justify-center gap-2 rounded-[10px] border border-dashed border-ink/20 text-[13px] text-sub transition-colors duration-150 hover:bg-raised">
            <Plus size={16} /> Dodaj nawyk
          </button>
        </div>
      ),
    },
    {
      id: 'shop', title: 'Sklep nagród', meta: state.shopItems.length ? String(state.shopItems.length) : '',
      body: (
        <div className="flex flex-col gap-2">
          {shop.length === 0 && <p className="text-[13px] text-mute">Dodaj nagrody, za które wydasz monety z zadań</p>}
          {shop.map((it) => (
            <div key={it.id} className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-raised text-sub"><ShoppingBag size={16} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{it.name}</p>
                <p className="num text-xs text-mute">{fmtInt(it.price)} monet{it.ownedCount ? ` · ${it.ownedCount}×` : ''}</p>
              </div>
              <button onClick={(e) => buyItem(state, mutate, pushToast, it, e.currentTarget)}
                className={`h-8 rounded-lg px-3 text-[13px] transition-[background-color,transform] duration-150 active:scale-[0.97] ${state.coins >= it.price ? 'bg-ink text-white hover:bg-ink-2' : 'bg-raised text-mute'}`}>Kup</button>
            </div>
          ))}
          <button onClick={() => go('nagrody')} className="mt-1 text-left text-[13px] text-sub underline underline-offset-4 hover:text-ink">Wszystkie nagrody</button>
        </div>
      ),
    },
    {
      id: 'ach', title: 'Osiągnięcia', meta: `${unlocked.length}/${ACHIEVEMENTS.length}`,
      body: (
        <div className="flex flex-col gap-2.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-raised">
            <motion.div className="h-full rounded-full bg-ink" initial={{ width: 0 }} animate={{ width: `${(unlocked.length / ACHIEVEMENTS.length) * 100}%` }} transition={spring} />
          </div>
          {recent.map((a) => (
            <div key={a.id} className="flex items-center gap-2 text-sm"><Horizon size={14} className="text-ink" /><span className="truncate">{a.name}</span><span className="ml-auto truncate text-xs text-mute">{a.desc}</span></div>
          ))}
          {nextAch && (
            <div className="flex items-center gap-2 text-sm text-mute"><Lock size={14} /><span className="truncate">{nextAch.name}</span><span className="ml-auto truncate text-xs">{nextAch.desc}</span></div>
          )}
        </div>
      ),
    },
  ];

  return (
    <Card delay={delay} className="h-full p-1">
      {sections.map((s, i) => (
        <div key={s.id} className={i ? 'border-t border-line' : ''}>
          <button onClick={() => setSec(sec === s.id ? null : s.id)} aria-expanded={sec === s.id} className="flex h-12 w-full items-center gap-2 rounded-xl px-4 text-left text-[1.05rem] font-medium tracking-tight transition-colors duration-150 hover:bg-raised/50">
            <span className="flex-1">{s.title}</span>
            {s.meta && <span className="num text-xs font-normal text-mute">{s.meta}</span>}
            <motion.span animate={{ rotate: sec === s.id ? 180 : 0 }} transition={{ duration: 0.18 }} className="text-mute"><CaretDown size={16} /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {sec === s.id && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                <div className="px-4 pb-4">{s.body}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </Card>
  );
}

// ===========================================================================
const H0 = 0;   // grid covers the whole day; the view auto-scrolls to "now"
const H1 = 24;  // grid ends at midnight
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const addMin = (hhmm, n) => { const t = Math.min(23 * 60 + 59, toMin(hhmm) + n); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
const rangeLabel = (a, b) => a.getMonth() === b.getMonth()
  ? `${a.getDate()}–${b.getDate()} ${MONTHS_GEN[a.getMonth()].slice(0, 3)}`
  : `${a.getDate()} ${MONTHS_GEN[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${MONTHS_GEN[b.getMonth()].slice(0, 3)}`;

export function WeekCalendar({ delay, big = false, className = '' }) {
  const { state, mutate, pushToast } = useStore();
  const { open } = useModals();
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(id); }, []);
  const rowH = big ? 60 : 50;
  const scroller = useRef(null);

  const ws = addDays(weekStart(), offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const todayStr = ymd(now);
  const mid = days[3];

  const from = ymd(days[0]), to = ymd(days[6]);
  const events = useMemo(() => eventsInRange(state, from, to), [state.events, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tasks with a due date: timed ones sit in the grid, the rest as chips under the day header.
  const due = useMemo(() => state.tasks.filter((t) => t.dueDate && t.dueDate >= from && t.dueDate <= to), [state.tasks, from, to]);
  const byDay = useMemo(() => {
    const m = {};
    days.forEach((d) => {
      const ds = ymd(d);
      const items = [
        ...events.filter((e) => e.date === ds).map((e) => ({ ...e, kind: 'event' })),
        ...due.filter((t) => t.dueDate === ds && t.dueTime).map((t) => ({ ...t, kind: 'task', key: 'task-' + t.id, start: t.dueTime, end: addMin(t.dueTime, 30) })),
      ];
      m[ds] = layoutDay(items);
    });
    return m;
  }, [events, due]); // eslint-disable-line react-hooks/exhaustive-deps
  // The next upcoming event gets the dark "focus" treatment, like the reference design.
  const nextKey = useMemo(() => {
    const n = ymd(now) + ' ' + now.toTimeString().slice(0, 5);
    return eventsInRange(state, ymd(now), ymd(addDays(now, 14))).find((e) => `${e.date} ${e.end}` > n)?.key;
  }, [state.events, now]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleTask = (t, el) => {
    if (t.completed) { open('task', t); return; }
    finishTask({ mutate, state, pushToast }, t, el);
  };
  const allDay = days.map((d) => due.filter((t) => t.dueDate === ymd(d) && !t.dueTime));
  const hasAllDay = allDay.some((l) => l.length);

  useEffect(() => {
    // Start the viewport an hour before "now" (or 8:00 on other weeks).
    const h = offset === 0 ? Math.max(H0, new Date().getHours() - 1) : 8;
    if (scroller.current) scroller.current.scrollTop = (h - H0) * rowH;
  }, [offset, rowH]);

  const slotClick = (d, e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const mins = H0 * 60 + Math.floor(((e.clientY - r.top) / rowH) * 2) * 30;
    const h = Math.min(22, Math.floor(mins / 60));
    open('event', { date: ymd(d), start: `${String(h).padStart(2, '0')}:${mins % 60 ? '30' : '00'}` });
  };

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const prev = [addDays(ws, -7), addDays(ws, -1)];
  const next = [addDays(ws, 7), addDays(ws, 13)];

  return (
    <Card delay={delay} className={`flex h-full min-w-0 flex-col p-4 sm:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => setOffset(offset - 1)} className="flex h-8 items-center gap-1 rounded-lg border border-line bg-card px-2.5 text-xs text-sub transition-colors duration-150 hover:bg-raised hover:text-ink">
          <CaretLeft size={12} /> <span className="hidden sm:inline">{rangeLabel(...prev)}</span>
        </button>
        <button onClick={() => setOffset(0)} className="text-center" title="Wróć do bieżącego tygodnia">
          <span className="text-[1.05rem] font-medium tracking-tight">{MONTHS[mid.getMonth()]} {mid.getFullYear()}</span>
          {offset !== 0 && <span className="block text-[11px] text-mute">wróć do dziś</span>}
        </button>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setOffset(offset + 1)} className="flex h-8 items-center gap-1 rounded-lg border border-line bg-card px-2.5 text-xs text-sub transition-colors duration-150 hover:bg-raised hover:text-ink">
            <span className="hidden sm:inline">{rangeLabel(...next)}</span> <CaretRight size={12} />
          </button>
          <button aria-label="Dodaj wydarzenie" onClick={() => open('event', { date: todayStr })} className="grid size-8 place-items-center rounded-lg bg-ink text-white transition-[background-color,transform] duration-150 hover:bg-ink-2 active:scale-[0.97]"><Plus size={16} /></button>
        </div>
      </div>

      <div className="no-scrollbar -mx-1 mt-3 overflow-x-auto px-1">
        <div className="min-w-[560px]">
          <div className="grid grid-cols-[44px_repeat(7,1fr)] pb-2">
            <span />
            {days.map((d, i) => {
              const isT = ymd(d) === todayStr;
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span className={`text-[11px] ${isT ? 'text-ink' : 'text-mute'}`}>{DAY_SHORT[i]}</span>
                  <span className={`num text-sm leading-7 ${isT ? 'font-medium text-ink' : 'text-sub'}`}>{d.getDate()}</span>
                  {isT ? <Horizon size={14} className="-mt-1 text-ink" /> : <span className="-mt-1 h-[9px]" />}
                </div>
              );
            })}
          </div>
          {hasAllDay && (
            <div className="grid grid-cols-[44px_repeat(7,1fr)] gap-y-1 border-t border-dashed border-ink/10 py-1.5">
              <span className="self-center pr-2 text-right text-[11px] text-mute">termin</span>
              {allDay.map((list, i) => (
                <div key={i} className="flex min-w-0 flex-col gap-1 px-[3px]">
                  {list.map((t) => (
                    <button key={t.id} onClick={(e) => toggleTask(t, e.currentTarget)} title={t.completed ? 'Zrobione — kliknij, by edytować' : 'Kliknij, by odhaczyć'}
                      className={`flex h-6 min-w-0 items-center gap-1 rounded-md border border-dashed px-1.5 text-left text-[11px] transition-colors duration-150 ${t.completed ? 'border-line text-mute line-through' : 'border-ink/25 bg-card hover:bg-raised'}`}>
                      <span className={`grid size-3 shrink-0 place-items-center rounded-full border ${t.completed ? 'border-transparent bg-sun text-ink' : 'border-ink/40'}`}>{t.completed && <Check size={8} weight="bold" />}</span>
                      <span className="truncate">{t.title}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div ref={scroller} className="thin-scroll relative overflow-y-auto" style={{ height: big ? 'min(640px, 62dvh)' : 4.6 * rowH }}>
            <div className="relative grid grid-cols-[44px_repeat(7,1fr)]" style={{ height: (H1 - H0) * rowH }}>
              {/* hour labels + lines */}
              {Array.from({ length: H1 - H0 }, (_, i) => (
                <div key={i} className="pointer-events-none absolute inset-x-0 flex items-start" style={{ top: i * rowH }}>
                  <span className="w-[44px] -translate-y-1/2 pr-2 text-right num text-[11px] text-mute">{i ? `${H0 + i}:00` : ''}</span>
                  <span className="mt-0 h-px flex-1 bg-[repeating-linear-gradient(to_right,rgb(30_30_28/0.1)_0_3px,transparent_3px_7px)]" />
                </div>
              ))}
              <span />
              {days.map((d, i) => {
                const ds = ymd(d);
                const isT = ds === todayStr;
                return (
                  <div key={i} onClick={(e) => slotClick(d, e)} className={`relative cursor-cell border-l border-dashed border-ink/[0.07] ${isT ? 'bg-raised/40' : ''}`}>
                    {isT && nowMin >= H0 * 60 && (
                      <div className="pointer-events-none absolute inset-x-0 z-[2] flex items-center" style={{ top: ((nowMin - H0 * 60) / 60) * rowH }}>
                        <span className="-ml-1 size-2 rounded-full bg-rose" /><span className="h-px flex-1 bg-rose" />
                      </div>
                    )}
                    {byDay[ds].map((ev) => {
                      const s = Math.max(H0 * 60, toMin(ev.start)), e2 = Math.max(s + 20, toMin(ev.end));
                      const pos = { top: ((s - H0 * 60) / 60) * rowH + 1, height: ((e2 - s) / 60) * rowH - 2, left: `calc(${(ev.col / ev.cols) * 100}% + 3px)`, width: `calc(${100 / ev.cols}% - 6px)` };
                      if (ev.kind === 'task') {
                        return (
                          <button key={ev.key} onClick={(e) => { e.stopPropagation(); toggleTask(ev, e.currentTarget); }} style={pos}
                            className={`absolute z-[1] flex items-start gap-1 overflow-hidden rounded-lg border border-dashed px-1.5 py-1 text-left text-[11px] transition-colors duration-150 ${ev.completed ? 'border-line bg-card/60 text-mute line-through' : 'border-ink/25 bg-card hover:bg-raised'}`}>
                            <span className={`mt-px grid size-3 shrink-0 place-items-center rounded-full border ${ev.completed ? 'border-transparent bg-sun text-ink' : 'border-ink/40'}`}>{ev.completed && <Check size={8} weight="bold" />}</span>
                            <span className="truncate font-medium">{ev.title}</span>
                          </button>
                        );
                      }
                      const dark = ev.key === nextKey;
                      return (
                        <motion.button
                          key={ev.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={spring}
                          onClick={(e) => { e.stopPropagation(); open('event', { ...state.events.find((x) => x.id === ev.id), occDate: ev.date }); }}
                          className={`absolute z-[1] overflow-hidden rounded-lg px-2 py-1.5 text-left transition-colors duration-150 ${dark ? 'bg-ink text-white hover:bg-ink-2' : 'border border-line bg-card text-ink shadow-[var(--shadow-card)] hover:bg-raised'}`}
                          style={pos}
                        >
                          <p className="flex items-center gap-1 truncate text-[11px] leading-tight font-medium">{ev.repeat && ev.repeat !== 'none' && <Repeat size={10} className="shrink-0 opacity-60" />}<span className="truncate">{ev.title}</span></p>
                          <p className={`truncate num text-[11px] ${dark ? 'text-white/55' : 'text-mute'}`}>{ev.start}–{ev.end}</p>
                          {ev.note && <p className={`truncate text-[11px] ${dark ? 'text-white/55' : 'text-mute'}`}>{ev.note}</p>}
                        </motion.button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      {events.length === 0 && due.length === 0 && <p className="mt-2 text-center text-xs text-mute">Pusty tydzień — kliknij w siatkę, żeby dodać wydarzenie</p>}
    </Card>
  );
}
