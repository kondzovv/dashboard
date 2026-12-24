// Money chart data, ported from the original app (same range ids, so the user's saved
// state.moneyCharts keep working). Rendering lives in components/MoneyChart.jsx.
import { ymd, addDays, weekStart } from './logic';

export const MONEY_RANGES = [
  { id: 'today', label: 'Dziś' },
  { id: 'yesterday', label: 'Wczoraj' },
  { id: 'thisWeek', label: 'Ten tydzień' },
  { id: 'thisMonth', label: 'Ten miesiąc' },
  { id: 'lastMonth', label: 'Ostatni miesiąc' },
  { id: 'last3Months', label: 'Ostatnie 3 mies.' },
  { id: 'thisYear', label: 'Ten rok' },
  { id: 'lastYear', label: 'Ostatni rok' },
];
export const METRICS = [
  { value: 'sum', label: 'Suma' },
  { value: 'source', label: 'Wg źródła' },
  { value: 'count', label: 'Liczba wpisów' },
];
const MONTH_SHORT = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];
// Warm categorical palette for the light surface; "Inne" is always neutral.
export const SERIES = ['#1E1E1C', '#E2B72C', '#6FBF8E', '#E2735F', '#6C8FD6', '#B07CC6', '#D9925B', '#8B887F'];
export const seriesColor = (i, name) => (name === 'Inne' ? '#CFCBBF' : SERIES[i % SERIES.length]);
export const rangeLabel = (id) => MONEY_RANGES.find((r) => r.id === id)?.label || '';
const srcOf = (e) => (e.source || '').trim() || 'Inne';

export function rangeBounds(id) {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const Y = now.getFullYear(), M = now.getMonth();
  switch (id) {
    case 'today': return { start: new Date(now), end: new Date(now) };
    case 'yesterday': return { start: addDays(now, -1), end: addDays(now, -1) };
    case 'thisWeek': { const s = weekStart(now); return { start: s, end: addDays(s, 6) }; }
    case 'lastMonth': return { start: new Date(Y, M - 1, 1), end: new Date(Y, M, 0) };
    case 'last3Months': return { start: new Date(Y, M - 2, 1), end: new Date(Y, M + 1, 0) };
    case 'thisYear': return { start: new Date(Y, 0, 1), end: new Date(Y, 11, 31) };
    case 'lastYear': return { start: new Date(Y - 1, 0, 1), end: new Date(Y - 1, 11, 31) };
    default: return { start: new Date(Y, M, 1), end: new Date(Y, M + 1, 0) };
  }
}

function buckets(id) {
  const { start, end } = rangeBounds(id);
  const now = new Date(); now.setHours(0, 0, 0, 0); const tk = ymd(now);
  const out = [];
  if (id === 'thisWeek') {
    ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'].forEach((l, i) => { const d = addDays(start, i); out.push({ label: l, start: d, end: d, cur: ymd(d) === tk, future: d > now }); });
  } else if (id === 'thisMonth' || id === 'lastMonth') {
    const days = Math.round((end - start) / 86400000) + 1;
    for (let i = 0; i < days; i++) {
      const d = addDays(start, i); const day = d.getDate();
      out.push({ label: day === 1 || day % 5 === 0 ? (days - day < 3 && day !== days ? '' : String(day)) : i === days - 1 ? String(day) : '', start: d, end: d, cur: ymd(d) === tk, future: d > now });
    }
  } else if (id === 'last3Months') {
    let ws = weekStart(start);
    while (ws <= end) { const we = addDays(ws, 6); out.push({ label: `${ws.getDate()}.${ws.getMonth() + 1}`, start: new Date(ws), end: we, cur: now >= ws && now <= we, future: ws > now }); ws = addDays(ws, 7); }
    out.forEach((b, i) => { if (i % 3 !== 0 && i !== out.length - 1) b.label = ''; });
    if (out.length > 2) out[out.length - 2].label = ''; // keep the last label clear of its neighbour
  } else if (id === 'thisYear' || id === 'lastYear') {
    const yr = start.getFullYear();
    for (let m = 0; m < 12; m++) out.push({ label: MONTH_SHORT[m], start: new Date(yr, m, 1), end: new Date(yr, m + 1, 0), cur: yr === now.getFullYear() && m === now.getMonth(), future: new Date(yr, m, 1) > now });
  }
  return out;
}

/** → {mode:'bars'|'line'|'donut', buckets|slices, total, count, empty} */
export function computeMoney(state, rangeId, metric = 'sum', sourceFilter = '') {
  const { start, end } = rangeBounds(rangeId);
  const s0 = ymd(start), e0 = ymd(end);
  let entries = (state.earnings || []).filter((e) => e.date >= s0 && e.date <= e0);
  if (sourceFilter) entries = entries.filter((e) => srcOf(e) === sourceFilter);
  const total = entries.reduce((a, e) => a + (e.amount || 0), 0);
  const count = entries.length;

  if (metric === 'source') {
    const by = {};
    entries.forEach((e) => { by[srcOf(e)] = (by[srcOf(e)] || 0) + (e.amount || 0); });
    let slices = Object.entries(by).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    if (slices.length > 8) { const head = slices.slice(0, 7); head.push({ name: 'Inne', value: slices.slice(7).reduce((a, s) => a + s.value, 0) }); slices = head; }
    return { mode: 'donut', slices, total, count, metric, empty: total <= 0 };
  }
  const single = rangeId === 'today' || rangeId === 'yesterday';
  let bs;
  if (single) {
    const by = {};
    entries.forEach((e) => { const k = srcOf(e); by[k] = by[k] || { sum: 0, n: 0 }; by[k].sum += e.amount || 0; by[k].n++; });
    bs = Object.entries(by).map(([name, v]) => ({ label: name, full: name, value: metric === 'count' ? v.n : v.sum })).sort((a, b) => b.value - a.value);
  } else {
    bs = buckets(rangeId).map((d) => {
      const ds = ymd(d.start), de = ymd(d.end);
      const es = entries.filter((e) => e.date >= ds && e.date <= de);
      const full = ds === de ? `${d.start.getDate()}.${d.start.getMonth() + 1}` : `${d.start.getDate()}.${d.start.getMonth() + 1}–${d.end.getDate()}.${d.end.getMonth() + 1}`;
      return { label: d.label, full, cur: d.cur, future: d.future, value: metric === 'count' ? es.length : es.reduce((a, e) => a + (e.amount || 0), 0) };
    });
  }
  const mode = single || rangeId === 'thisWeek' || rangeId === 'thisYear' || rangeId === 'lastYear' ? 'bars' : 'line';
  return { mode, buckets: bs, total, count, metric, single, empty: (metric === 'count' ? count : total) <= 0 };
}

export function autoChartTitle(cfg) {
  const base = cfg.metric === 'source' ? 'Wg źródła' : cfg.metric === 'count' ? 'Liczba wpisów' : 'Zarobki';
  return cfg.source ? `${cfg.source} — ${rangeLabel(cfg.range)}` : `${base} — ${rangeLabel(cfg.range)}`;
}
