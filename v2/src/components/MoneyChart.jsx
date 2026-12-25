import { useState } from 'react';
import { motion } from 'motion/react';
import { spring } from './ui';
import { seriesColor } from '../lib/money';
import { fmtMoney, fmtShort } from '../lib/logic';

const rail = 'absolute inset-y-0 w-px bg-[repeating-linear-gradient(to_bottom,rgb(30_30_28/0.1)_0_2px,transparent_2px_6px)]';

/** One chart for every money view. `data` comes from computeMoney(). */
export default function MoneyChart({ data, height = 192, compact = false }) {
  const [hover, setHover] = useState(null);
  const fmt = (v) => (data.metric === 'count' ? `${v} ${v === 1 ? 'wpis' : v > 1 && v < 5 ? 'wpisy' : 'wpisów'}` : fmtMoney(v));

  if (data.empty) {
    return (
      <div style={{ height }} className="grid place-items-center rounded-[10px] border border-dashed border-ink/15 text-xs text-mute">
        Brak wpisów w tym zakresie
      </div>
    );
  }
  if (data.mode === 'donut') return <Donut data={data} compact={compact} fmt={fmt} />;

  const bs = data.buckets;
  const max = Math.max(1, ...bs.map((b) => b.value));
  const active = hover != null ? bs[hover] : bs.find((b) => b.cur) || null;
  const readout = (
    <div className={`flex items-baseline justify-between text-xs text-mute ${compact ? 'mb-1' : 'mb-2'}`}>
      <span className="truncate">{active ? active.full : 'Najedź na wykres'}</span>
      <span className="num shrink-0 pl-2 text-sm text-ink">{active ? fmt(active.value) : ''}</span>
    </div>
  );

  if (data.mode === 'line') {
    const n = bs.length;
    const upto = bs.findIndex((b) => b.future); // stop the line at today
    const last = upto === -1 ? n - 1 : Math.max(0, upto - 1);
    const X = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100);
    const Y = (v) => 100 - (v / max) * 88 - 4;
    const pts = bs.slice(0, last + 1).map((b, i) => `${X(i)},${Y(b.value)}`);
    const area = `M${X(0)},100 L${pts.join(' L')} L${X(last)},100 Z`;
    const h = hover ?? bs.findIndex((b) => b.cur);
    return (
      <div>
        {readout}
        <div className="chart-draw relative" style={{ height }} onMouseLeave={() => setHover(null)} role="img" aria-label="Wykres liniowy zarobków">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path d={area} fill="rgb(243 207 82 / 0.28)" />
            <polyline points={pts.join(' ')} fill="none" stroke="var(--color-ink)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          {h >= 0 && h <= last && (
            <>
              <span className="pointer-events-none absolute inset-y-0 w-px bg-ink/20" style={{ left: `${X(h)}%` }} />
              <span className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sun shadow" style={{ left: `${X(h)}%`, top: `${Y(bs[h].value)}%` }} />
            </>
          )}
          <div className="absolute inset-0 flex">
            {bs.map((b, i) => (
              <button key={i} aria-label={`${b.full}: ${fmt(b.value)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} className="h-full flex-1" />
            ))}
          </div>
        </div>
        <Labels bs={bs} line />
      </div>
    );
  }

  return (
    <div>
      {readout}
      <div className="flex items-end gap-[3px] sm:gap-1.5" style={{ height }} onMouseLeave={() => setHover(null)} role="img" aria-label="Wykres słupkowy zarobków">
        {bs.map((b, i) => (
          <button key={i} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} aria-label={`${b.full}: ${fmt(b.value)}`}
            className={`relative flex h-full flex-1 flex-col items-center justify-end ${bs.length <= 3 ? 'max-w-[90px]' : ''}`}>
            <span className={rail} />
            <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: (i / bs.length) * 0.6 }}
              style={b.value ? { height: `${Math.max(4, (b.value / max) * 100)}%`, originY: 1 } : undefined}
              className={`relative w-full overflow-hidden rounded-full transition ${!compact && b.value === max && b.value > 0 ? 'bar-glint' : ''} ${compact ? 'max-w-[12px]' : 'max-w-[22px]'} ${b.value ? (b.cur ? 'bg-sun' : hover === i ? 'bg-ink' : 'bg-ink/80') : 'h-1 bg-ink/10'} ${b.future ? 'opacity-30' : ''}`} />
          </button>
        ))}
      </div>
      <Labels bs={bs} />
    </div>
  );
}

/** Axis labels placed under their bar/point; never truncated. */
function Labels({ bs, line = false }) {
  const n = bs.length;
  const pos = (i) => (line ? (n === 1 ? 50 : (i / (n - 1)) * 100) : ((i + 0.5) / n) * 100);
  if (n <= 3 && !line) {
    return (
      <div className="mt-2 flex gap-1.5">
        {bs.map((b, i) => <span key={i} className="max-w-[90px] min-w-0 flex-1 truncate text-center text-[11px] text-mute">{b.label}</span>)}
      </div>
    );
  }
  return (
    <div className="relative mt-2 h-3.5">
      {bs.map((b, i) => b.label && (
        <span key={i} style={{ left: `${pos(i)}%` }}
          className={`num absolute top-0 -translate-x-1/2 whitespace-nowrap text-[11px] ${line && i === 0 ? '!translate-x-0' : ''} ${line && i === n - 1 ? '!-translate-x-full' : ''} ${b.cur ? 'text-ink' : 'text-mute'}`}>{b.label}</span>
      ))}
    </div>
  );
}

function Donut({ data, compact, fmt }) {
  const [hover, setHover] = useState(null);
  const R = 15.915; // circumference = 100
  let acc = 0;
  const gap = data.slices.length > 1 ? 1.2 : 0;
  const act = hover != null ? data.slices[hover] : null;
  return (
    <div className={`flex items-center gap-5 ${compact ? 'flex-row' : 'flex-col sm:flex-row'}`}>
      <div className={`relative shrink-0 ${compact ? 'size-28' : 'size-44'}`}>
        <svg viewBox="0 0 42 42" className="size-full -rotate-90" role="img" aria-label="Podział zarobków wg źródła">
          <circle cx="21" cy="21" r={R} fill="none" stroke="rgb(30 30 28 / 0.06)" strokeWidth="6" />
          {data.slices.map((s, i) => {
            const pct = (s.value / data.total) * 100;
            const el = (
              <motion.circle key={s.name} cx="21" cy="21" r={R} fill="none" stroke={seriesColor(i, s.name)} strokeWidth={hover === i ? 7 : 6}
                strokeDasharray={`${Math.max(0.1, pct - gap)} ${100 - Math.max(0.1, pct - gap)}`} strokeDashoffset={-acc}
                initial={{ opacity: 0 }} animate={{ opacity: hover == null || hover === i ? 1 : 0.35 }} transition={{ duration: 0.25 }}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
            );
            acc += pct;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`num font-normal ${compact ? 'text-base' : 'text-2xl'}`}>{fmtShort(act ? act.value : data.total)} zł</span>
          <span className="max-w-[80%] truncate text-[11px] text-mute">{act ? act.name : 'razem'}</span>
        </div>
      </div>
      <ul className="flex w-full min-w-0 flex-col gap-1.5">
        {data.slices.map((s, i) => (
          <li key={s.name} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={`flex items-center gap-2 text-xs transition ${hover != null && hover !== i ? 'opacity-50' : ''}`}>
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: seriesColor(i, s.name) }} />
            <span className="min-w-0 flex-1 truncate">{s.name}</span>
            <span className="num text-mute">{Math.round((s.value / data.total) * 100)}%</span>
            {!compact && <span className="num w-20 text-right">{fmt(s.value)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
