import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash, Wallet, Target } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { Card, Button, Chips, Empty, spring } from '../components/ui';
import { CountUp } from '../components/fx';
import { GoalCard } from '../components/cards';
import { fmtMoney, fmtShort, fmtInt, sumMonth, monthKey, ymd, MONTHS, MONTHS_GEN, MONTHS_LOC } from '../lib/logic';

const RANGES = [{ value: 'year', label: '12 miesięcy' }, { value: 'month', label: 'Ten miesiąc' }];

export default function MoneyPage() {
  const { state, mutate } = useStore();
  const { open } = useModals();
  const [range, setRange] = useState('year');
  const [hover, setHover] = useState(null);
  const now = new Date();
  const thisM = sumMonth(state);
  const lastKey = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const lastM = sumMonth(state, lastKey);
  const trend = lastM > 0 ? ((thisM - lastM) / lastM) * 100 : null;
  const total = state.earnings.reduce((a, e) => a + (e.amount || 0), 0);

  const buckets = useMemo(() => {
    if (range === 'year') {
      return Array.from({ length: 12 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
        const k = monthKey(d);
        return { k, label: MONTHS[d.getMonth()].slice(0, 3), full: `${MONTHS[d.getMonth()]} ${d.getFullYear()}`, v: sumMonth(state, k), cur: i === 11 };
      });
    }
    const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Array.from({ length: dim }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), i + 1);
      const k = ymd(d);
      return { k, label: String(i + 1), full: `${i + 1} ${MONTHS_GEN[d.getMonth()]}`, v: state.earnings.filter((e) => e.date === k).reduce((a, e) => a + e.amount, 0), cur: k === ymd(), future: d > now };
    });
  }, [range, state.earnings]); // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(1, ...buckets.map((b) => b.v));
  const active = hover != null ? buckets[hover] : buckets.find((b) => b.cur);

  const bySource = useMemo(() => {
    const m = {};
    state.earnings.filter((e) => e.date.startsWith(monthKey())).forEach((e) => { m[e.source || 'Inne'] = (m[e.source || 'Inne'] || 0) + e.amount; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [state.earnings]);

  const history = useMemo(() => {
    const g = {};
    [...state.earnings].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '')).forEach((e) => {
      const k = e.date.slice(0, 7); (g[k] = g[k] || []).push(e);
    });
    return Object.entries(g).slice(0, 6);
  }, [state.earnings]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm text-mute">W {MONTHS_LOC[now.getMonth()]}</p>
              <p className="num mt-1 text-5xl leading-none font-light md:text-6xl"><CountUp value={thisM} /> <span className="text-2xl text-mute">zł</span></p>
              <p className="mt-2 text-xs text-mute">
                {trend == null ? 'Brak danych z zeszłego miesiąca' : <><span className={trend >= 0 ? 'text-mint' : 'text-rose'}>{trend >= 0 ? '+' : ''}{Math.round(trend)}%</span> vs {MONTHS[new Date(now.getFullYear(), now.getMonth() - 1, 1).getMonth()].toLowerCase()} ({fmtMoney(lastM)})</>}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Chips options={RANGES} value={range} onChange={(v) => { setRange(v); setHover(null); }} />
              <Button className="!h-9 !px-4" onClick={() => open('earning')}><Plus size={14} /> Dodaj</Button>
            </div>
          </div>

          <div className="mt-6 flex items-baseline justify-between text-xs text-mute">
            <span>{active?.full}</span>
            <span className="num text-sm text-ink">{fmtMoney(active?.v || 0)}</span>
          </div>
          <div className="mt-2 flex h-48 items-end gap-[3px] sm:gap-1.5" onMouseLeave={() => setHover(null)} role="img" aria-label="Wykres zarobków">
            {buckets.map((b, i) => (
              <button key={b.k} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} title={`${b.full}: ${fmtMoney(b.v)}`}
                className="group relative flex h-full flex-1 flex-col items-center justify-end">
                <span className="absolute inset-y-0 w-px bg-[repeating-linear-gradient(to_bottom,rgb(30_30_28/0.1)_0_2px,transparent_2px_6px)]" />
                <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...spring, delay: i * 0.015 }}
                  style={b.v ? { height: `${Math.max(4, (b.v / max) * 100)}%`, originY: 1 } : undefined}
                  className={`relative w-full max-w-[22px] rounded-full transition ${b.v ? (b.cur ? 'bg-sun' : hover === i ? 'bg-ink' : 'bg-ink/80') : 'h-1 bg-ink/10'} ${b.future ? 'opacity-30' : ''}`} />
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-[3px] sm:gap-1.5">
            {buckets.map((b, i) => (
              <span key={b.k} className={`flex-1 text-center text-[10px] num ${b.cur ? 'text-ink' : 'text-mute'} ${range === 'month' && i % 5 !== 0 && !b.cur ? 'invisible' : ''}`}>{b.label}</span>
            ))}
          </div>
        </Card>

        <Card className="p-5 sm:p-6" delay={0.06}>
          <h2 className="text-[1.05rem] font-medium tracking-tight">Historia</h2>
          {history.length === 0 ? (
            <Empty icon={<Wallet size={18} />} title="Brak zarobków" sub="Dodaj pierwszy — wykres zacznie się wypełniać." />
          ) : history.map(([k, list]) => (
            <div key={k} className="mt-4">
              <div className="flex justify-between border-b border-line pb-2 text-xs text-mute">
                <span>{MONTHS[+k.slice(5) - 1]} {k.slice(0, 4)}</span><span className="num">{fmtMoney(list.reduce((a, e) => a + e.amount, 0))}</span>
              </div>
              {list.map((e) => (
                <div key={e.id} className="group flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                  <span className="w-12 shrink-0 text-xs text-mute num">{e.date.slice(8)}.{e.date.slice(5, 7)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{e.note || e.source}</span>
                    {e.note && <span className="block text-[11px] text-mute">{e.source}</span>}
                  </span>
                  <span className="num text-sm">+{fmtMoney(e.amount)}</span>
                  <button aria-label="Usuń" onClick={() => mutate((s) => { s.earnings = s.earnings.filter((x) => x.id !== e.id); })}
                    className="grid size-7 place-items-center rounded-full text-ink/30 opacity-100 transition hover:bg-rose/10 hover:text-rose sm:opacity-0 sm:group-hover:opacity-100"><Trash size={14} /></button>
                </div>
              ))}
            </div>
          ))}
        </Card>
      </div>

      <aside className="flex flex-col gap-4">
        <GoalCard delay={0.04} />
        <Card className="p-5" delay={0.08}>
          <h2 className="text-[1.05rem] font-medium tracking-tight">Źródła w tym miesiącu</h2>
          {bySource.length === 0 ? <p className="mt-3 text-xs text-mute">Jeszcze nic w tym miesiącu.</p> : (
            <div className="mt-4 flex flex-col gap-3">
              {bySource.map(([name, v], i) => (
                <div key={name}>
                  <div className="flex justify-between text-sm"><span>{name}</span><span className="num">{fmtShort(v)} zł</span></div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/[0.07]">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${(v / bySource[0][1]) * 100}%` }} transition={{ ...spring, delay: 0.1 + i * 0.05 }}
                      className={`h-full rounded-full ${i === 0 ? 'bg-sun' : 'bg-ink'}`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5" delay={0.12}>
          <dl className="grid grid-cols-2 gap-4">
            {[['Łącznie', fmtShort(total) + ' zł'], ['Wpisów', fmtInt(state.earnings.length)], ['Zaliczone cele', state.goalsHitTotal || 0], ['Średnio / wpis', state.earnings.length ? fmtShort(total / state.earnings.length) + ' zł' : '—']].map(([k, v]) => (
              <div key={k}><dt className="text-[11px] text-mute">{k}</dt><dd className="num text-2xl font-light">{v}</dd></div>
            ))}
          </dl>
        </Card>
      </aside>
    </div>
  );
}
