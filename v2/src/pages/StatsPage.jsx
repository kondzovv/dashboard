import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Play } from '@phosphor-icons/react';
import { YearSuns } from '../components/wow3';
import { useStore } from '../lib/store';
import { Card, CardHead, spring } from '../components/ui';
import { ymd, addDays, fmtInt, fmtShort, DAY_SHORT, ACHIEVEMENTS, weekStart, habitStreak } from '../lib/logic';

const utcDay = (i) => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
const shortDate = (k) => `${+k.slice(8)}.${+k.slice(5, 7)}`;

/** Compact 14-day bar chart with hover readout, same look as the money charts. */
function DayBars({ days, unit, accent = 'bg-sun' }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...days.map((d) => d.v));
  const sel = hover ?? days.length - 1;
  const total = days.reduce((a, d) => a + d.v, 0);
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between text-xs text-mute">
        <span>{hover == null ? 'Dziś' : shortDate(days[sel].k)} <span className="text-ink/40">· 14 dni: {fmtInt(total)} {unit}</span></span>
        <span className="num text-sm text-ink">{fmtInt(days[sel].v)} {unit}</span>
      </div>
      <div className="flex h-36 items-end gap-1" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <button key={d.k} aria-label={`${shortDate(d.k)}: ${d.v} ${unit}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)}
            className="flex h-full flex-1 items-end justify-center">
            <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...spring, delay: i * 0.02 }}
              style={{ height: d.v ? `${Math.max(5, (d.v / max) * 100)}%` : undefined, originY: 1 }}
              className={`w-full max-w-[18px] rounded-full ${d.v ? (i === days.length - 1 ? accent : hover === i ? 'bg-ink' : 'bg-ink/80') : 'h-1 bg-ink/10'}`} />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-mute num">
        <span>{shortDate(days[0].k)}</span><span>{shortDate(days[7].k)}</span><span className="text-ink">dziś</span>
      </div>
    </div>
  );
}

export default function StatsPage() {
  const { state } = useStore();

  const coins = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const k = utcDay(13 - i);
    return { k, v: state.history.find((h) => h.date === k)?.coins || 0 };
  }), [state.history]);

  const focus = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const k = ymd(addDays(new Date(), i - 13));
    return { k, v: state.focusSessions.filter((f) => f.date === k).reduce((a, f) => a + (f.minutes || 0), 0) };
  }), [state.focusSessions]);

  const cats = useMemo(() => {
    const rows = state.categories.map((c) => ({ ...c, n: state.categoryStats[c.id] || 0 })).filter((c) => c.n > 0).sort((a, b) => b.n - a.n);
    return { rows, sum: rows.reduce((a, c) => a + c.n, 0) };
  }, [state.categories, state.categoryStats]);

  // 8 weeks × 7 days, share of habits done per day.
  const heat = useMemo(() => {
    const start = addDays(weekStart(), -7 * 7);
    const today = ymd();
    return Array.from({ length: 8 }, (_, w) => Array.from({ length: 7 }, (_, d) => {
      const k = ymd(addDays(start, w * 7 + d));
      const n = state.habits.filter((h) => h.log?.[k]).length;
      return { k, pct: state.habits.length ? n / state.habits.length : 0, n, future: k > today, today: k === today };
    }));
  }, [state.habits]);

  const focusTotal = state.focusSessions.reduce((a, f) => a + (f.minutes || 0), 0);
  const earned = state.earnings.reduce((a, e) => a + (e.amount || 0), 0);
  const habitDays = state.habits.reduce((a, h) => a + Object.values(h.log || {}).filter(Boolean).length, 0);
  const lifetime = [
    ['Zadań zrobionych', fmtInt(state.tasksCompleted)],
    ['Monet zarobionych', fmtInt(state.totalCoinsEarned)],
    ['Monet wydanych', fmtInt(state.totalCoinsSpent || 0)],
    ['Najdłuższa seria', `${state.bestStreak || 0} dni`],
    ['Focus łącznie', focusTotal >= 60 ? `${Math.floor(focusTotal / 60)} h ${focusTotal % 60} min` : `${focusTotal} min`],
    ['Sesji focus', fmtInt(state.focusSessions.length)],
    ['Zarobione', `${fmtShort(earned)} zł`],
    ['Odhaczonych nawyków', fmtInt(habitDays)],
    ['Osiągnięcia', `${ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length}/${ACHIEVEMENTS.length}`],
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <button onClick={() => window.dispatchEvent(new Event('wrapped'))}
        className="wr-bg-3 relative col-span-full flex min-h-28 items-center justify-between gap-4 overflow-hidden rounded-[var(--radius-card)] p-5 text-left text-white transition-transform duration-200 active:scale-[0.99] sm:p-6">
        <span>
          <span className="block text-[13px] text-white/65">Jak w historyjkach</span>
          <span className="mt-1 block text-2xl font-light tracking-tight sm:text-3xl">Podsumowanie tygodnia</span>
        </span>
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur"><Play size={18} weight="fill" /></span>
      </button>
      <YearSuns />
      <Card className="p-5 sm:p-6">
        <CardHead title="Monety — 14 dni" />
        <div className="mt-4"><DayBars days={coins} unit="monet" /></div>
      </Card>
      <Card className="p-5 sm:p-6" delay={0.04}>
        <CardHead title="Focus — 14 dni" />
        <div className="mt-4"><DayBars days={focus} unit="min" /></div>
      </Card>
      <Card className="p-5 sm:p-6 md:col-span-2 lg:col-span-1" delay={0.08}>
        <CardHead title="Zadania wg kategorii" />
        {cats.rows.length === 0 ? <p className="mt-4 text-xs text-mute">Zrób kilka zadań z kategorią — pojawi się tu podział.</p> : (
          <>
            <div className="mt-5 flex h-3 gap-1 overflow-hidden">
              {cats.rows.map((c, i) => (
                <motion.span key={c.id} initial={{ flexGrow: 0 }} animate={{ flexGrow: c.n }} transition={{ ...spring, delay: i * 0.05 }} className="rounded-full" style={{ background: c.color, flexBasis: 0 }} />
              ))}
            </div>
            <ul className="mt-5 flex flex-col gap-2.5">
              {cats.rows.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 text-sm">
                  <span className="size-2.5 rounded-full" style={{ background: c.color }} />
                  <span className="flex-1">{c.name}</span>
                  <span className="num text-mute">{Math.round((c.n / cats.sum) * 100)}%</span>
                  <span className="num w-10 text-right">{c.n}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card className="p-5 sm:p-6 md:col-span-2" delay={0.12}>
        <CardHead title="Nawyki — 8 tygodni">
          <span className="flex items-center gap-1.5 text-[11px] text-mute">mniej
            {[0.15, 0.4, 0.7, 1].map((o) => <span key={o} className="size-3 rounded-[4px] bg-sun-deep" style={{ opacity: o }} />)} więcej</span>
        </CardHead>
        {state.habits.length === 0 ? <p className="mt-4 text-xs text-mute">Dodaj nawyk na pulpicie, żeby zobaczyć mapę.</p> : (
          <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
          <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto">
            <div className="grid grid-rows-7 gap-1.5 text-[11px] text-mute">
              {DAY_SHORT.map((d) => <span key={d} className="flex h-7 items-center sm:h-8">{d}</span>)}
            </div>
            <div className="flex gap-1.5">
              {heat.map((week, w) => (
                <div key={w} className="grid grid-rows-7 gap-1.5">
                  {week.map((c) => (
                    <span key={c.k} title={`${shortDate(c.k)}: ${c.n}/${state.habits.length}`}
                      className={`size-7 rounded-[7px] sm:size-8 ${c.future ? 'border border-dashed border-ink/10' : c.pct ? 'bg-sun-deep' : 'bg-ink/[0.06]'} ${c.today ? 'ring-2 ring-ink ring-offset-1 ring-offset-canvas' : ''}`}
                      style={c.pct && !c.future ? { opacity: 0.2 + c.pct * 0.8 } : undefined} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <ul className="flex min-w-0 flex-1 flex-col gap-3">
            {state.habits.map((h) => {
              const days = heat.flat().filter((c) => !c.future);
              const pct = Math.round((days.filter((c) => h.log?.[c.k]).length / days.length) * 100);
              return (
                <li key={h.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate">{h.name}</span>
                    <span className="num shrink-0 text-xs text-mute">seria {habitStreak(h)} · <span className="text-ink">{pct}%</span></span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={spring} className="h-full rounded-full bg-sun-deep" />
                  </div>
                </li>
              );
            })}
          </ul>
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6" delay={0.16}>
        <CardHead title="Od początku" />
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
          {lifetime.map(([k, v]) => (
            <div key={k}><dt className="text-[11px] text-mute">{k}</dt><dd className="num text-xl font-normal">{v}</dd></div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
