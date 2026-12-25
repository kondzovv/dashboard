import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash, Wallet, X } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { Card, Button, Chips, Empty, inputCls, spring } from '../components/ui';
import { GoalCard } from '../components/cards';
import MoneyChart from '../components/MoneyChart';
import { FlipNumber } from '../components/wow3';
import { MONEY_RANGES, computeMoney, autoChartTitle, rangeLabel } from '../lib/money';
import { fmtMoney, fmtShort, fmtInt, sumMonth, monthKey, MONTHS, MONTHS_LOC, SOURCE_PRESETS, allSources } from '../lib/logic';

export default function MoneyPage() {
  const { state, mutate } = useStore();
  const { open } = useModals();
  const [range, setRange] = useState('thisMonth');
  const now = new Date();
  const thisM = sumMonth(state);
  const lastKey = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const lastM = sumMonth(state, lastKey);
  const trend = lastM > 0 ? ((thisM - lastM) / lastM) * 100 : null;
  const total = state.earnings.reduce((a, e) => a + (e.amount || 0), 0);
  const main = useMemo(() => computeMoney(state, range, 'sum'), [state, range]);

  const bySource = useMemo(() => {
    const m = {};
    state.earnings.filter((e) => e.date.startsWith(monthKey())).forEach((e) => { const k = e.source || 'Inne'; m[k] = (m[k] || 0) + e.amount; });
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
              <p className="num mt-1 text-5xl leading-none font-light tracking-tight md:text-6xl"><FlipNumber value={thisM} /> <span className="text-2xl text-mute">zł</span></p>
              <p className="mt-2 text-xs text-mute">
                {trend == null ? 'Brak danych z zeszłego miesiąca' : <><span className={trend >= 0 ? 'text-mint' : 'text-rose'}>{trend >= 0 ? '+' : ''}{Math.round(trend)}%</span> vs {MONTHS[new Date(now.getFullYear(), now.getMonth() - 1, 1).getMonth()].toLowerCase()} ({fmtMoney(lastM)})</>}
              </p>
            </div>
            <Button className="!h-9 !px-4" onClick={() => open('earning')}><Plus size={14} /> Dodaj</Button>
          </div>
          <div className="no-scrollbar -mx-5 mt-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
            <Chips className="!flex-nowrap [&>button]:shrink-0 [&>button]:whitespace-nowrap" options={MONEY_RANGES.map((r) => ({ value: r.id, label: r.label }))} value={range} onChange={setRange} />
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-sm">{rangeLabel(range)}</span>
            <span className="num text-sm text-mute">razem <span className="text-ink">{fmtMoney(main.total)}</span> · {main.count} wpis.</span>
          </div>
          <div className="mt-3"><MoneyChart key={range} data={main} height={200} /></div>
        </Card>

        <section>
          <div className="mb-3 flex items-end justify-between px-1">
            <h2 className="text-[1.05rem] font-medium tracking-tight">Twoje wykresy</h2>
            <button onClick={() => open('chart')} className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-[13px] text-sub transition-colors duration-150 hover:bg-raised hover:text-ink"><Plus size={16} /> Dodaj wykres</button>
          </div>
          {state.moneyCharts.length === 0 ? (
            <button onClick={() => open('chart')} className="flex h-28 w-full items-center justify-center gap-2 rounded-[var(--radius-card)] border border-dashed border-ink/20 text-sm text-ink/60 transition hover:bg-raised">
              <Plus size={14} /> Dodaj mini-wykres: dowolny zakres, suma, źródła lub liczba wpisów
            </button>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <AnimatePresence initial={false}>
                {state.moneyCharts.map((c) => <MiniChart key={c.id} cfg={c} />)}
              </AnimatePresence>
            </div>
          )}
        </section>

        <Card className="p-5 sm:p-6" delay={0.06}>
          <h2 className="text-[1.05rem] font-medium tracking-tight">Historia</h2>
          {history.length === 0 ? (
            <Empty icon={<Wallet size={18} />} title="Brak zarobków" sub="Dodaj pierwszy, a wykres zacznie się wypełniać" />
          ) : history.map(([k, list]) => (
            <div key={k} className="mt-4">
              <div className="flex justify-between border-b border-line pb-2 text-xs text-mute">
                <span>{MONTHS[+k.slice(5) - 1]} {k.slice(0, 4)}</span><span className="num">{fmtMoney(list.reduce((a, e) => a + e.amount, 0))}</span>
              </div>
              {list.map((e) => (
                <div key={e.id} className="group flex items-center gap-1 border-b border-line last:border-0">
                  <button onClick={() => open('earning', e)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-2.5 text-left transition hover:bg-raised">
                    <span className="w-12 shrink-0 text-xs text-mute num">{e.date.slice(8)}.{e.date.slice(5, 7)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{e.note || e.source}</span>
                      {e.note && <span className="block text-[11px] text-mute">{e.source}</span>}
                    </span>
                    <span className="num text-sm">+{fmtMoney(e.amount)}</span>
                  </button>
                  <button aria-label="Usuń" onClick={() => mutate((s) => { s.earnings = s.earnings.filter((x) => x.id !== e.id); })}
                    className="grid size-7 place-items-center rounded-full text-ink/30 transition hover:bg-rose/10 hover:text-rose sm:opacity-0 sm:group-hover:opacity-100"><Trash size={14} /></button>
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
        <SourcesCard />
        <Card className="p-5" delay={0.16}>
          <dl className="grid grid-cols-2 gap-4">
            {[['Łącznie', fmtShort(total) + ' zł'], ['Wpisów', fmtInt(state.earnings.length)], ['Zaliczone cele', state.goalsHitTotal || 0], ['Średnio / wpis', state.earnings.length ? fmtShort(total / state.earnings.length) + ' zł' : '—']].map(([k, v]) => (
              <div key={k}><dt className="text-[11px] text-mute">{k}</dt><dd className="num text-2xl font-normal">{v}</dd></div>
            ))}
          </dl>
        </Card>
      </aside>
    </div>
  );
}

function MiniChart({ cfg }) {
  const { state, mutate } = useStore();
  const data = useMemo(() => computeMoney(state, cfg.range, cfg.metric, cfg.source), [state, cfg]);
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={spring}
      className="glass group rounded-[var(--radius-card)] p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{cfg.title || autoChartTitle(cfg)}</p>
          <p className="num text-2xl font-normal">{cfg.metric === 'count' ? `${data.count}` : fmtMoney(data.total)}</p>
        </div>
        <button aria-label="Usuń wykres" onClick={() => mutate((s) => { s.moneyCharts = s.moneyCharts.filter((c) => c.id !== cfg.id); })}
          className="grid size-8 shrink-0 place-items-center rounded-full text-ink/35 transition hover:bg-rose/10 hover:text-rose sm:opacity-0 sm:group-hover:opacity-100"><X size={14} /></button>
      </div>
      <MoneyChart data={data} height={110} compact />
    </motion.div>
  );
}

function SourcesCard() {
  const { state, mutate } = useStore();
  const [name, setName] = useState('');
  const custom = state.moneySources || [];
  const used = (n) => state.earnings.filter((e) => e.source === n).length;
  const add = () => {
    const n = name.trim();
    if (!n || allSources(state).includes(n)) return;
    mutate((s) => { s.moneySources.push({ name: n, emoji: '' }); });
    setName('');
  };
  return (
    <Card className="p-5" delay={0.12}>
      <h2 className="text-[1.05rem] font-medium tracking-tight">Twoje źródła</h2>
      <p className="mt-1 text-xs text-mute">Wbudowane: {SOURCE_PRESETS.join(', ')}.</p>
      <div className="mt-3 flex flex-col gap-1.5">
        {custom.map((s) => (
          <div key={s.name} className="flex items-center gap-2 text-sm">
            <span className="size-2 rounded-full bg-sun" />
            <span className="flex-1 truncate">{s.name}</span>
            <span className="text-[11px] text-mute num">{used(s.name)} wpis.</span>
            <button aria-label={`Usuń źródło ${s.name}`} onClick={() => mutate((st) => { st.moneySources = st.moneySources.filter((x) => x.name !== s.name); })}
              className="grid size-6 place-items-center rounded-full text-ink/35 hover:bg-rose/10 hover:text-rose"><X size={12} /></button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input className={`${inputCls} !h-9`} placeholder="Nowe źródło, np. YouTube" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <Button className="!h-9 !px-3" onClick={add} aria-label="Dodaj źródło"><Plus size={14} /></Button>
      </div>
      {custom.length > 0 && <p className="mt-2 text-[11px] text-mute">Usunięcie źródła nie zmienia starych wpisów.</p>}
    </Card>
  );
}
