// Port of the original dashboard's domain logic. Field names and formulas are kept
// identical so the old app (../index.html) and this one can share the same Firestore doc.

export const DEFAULT_STATE = {
  coins: 0,
  totalCoinsEarned: 0,
  totalCoinsSpent: 0,
  xp: 0,
  level: 1,
  streak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  tasksCompleted: 0,
  tasks: [],
  categories: [],
  shopItems: [],
  achievements: {},
  history: [],
  earnings: [],
  moneyCharts: [],
  moneySources: [],
  moneyGoal: 0,
  goalHitMonth: null,
  goalsHitTotal: 0,
  categoryStats: {},
  settings: { sound: true, vibrate: true },
  createdAt: null,
  // --- new in v2 (ignored by the old app, but preserved when it saves) ---
  profile: { name: '', role: '', photo: '' },
  focusSessions: [], // {id, date 'YYYY-MM-DD', minutes, endedAt}
  events: [],        // {id, title, date 'YYYY-MM-DD', start 'HH:MM', end 'HH:MM', note}
  habits: [],        // {id, name, log: {'YYYY-MM-DD': true}, createdAt}
  // --- wow pack ---
  boxes: 0,          // unopened reward boxes (one per 5 tasks)
  boxesOpened: 0,
  boostUntil: 0,     // ms timestamp; coins ×2 until then
  cardSkins: [],     // special card skins won from boxes
  skies: [],         // extra wallpapers won from boxes
  flags: {},         // one-off feats, e.g. {early: true}
  dayClosed: null,   // 'YYYY-MM-DD' of the last evening ritual
};

export const clone = (o) => JSON.parse(JSON.stringify(o));
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

export function normalize(data) {
  const s = Object.assign(clone(DEFAULT_STATE), data || {});
  for (const k of Object.keys(DEFAULT_STATE)) if (s[k] === undefined || s[k] === null && DEFAULT_STATE[k] !== null) s[k] = clone(DEFAULT_STATE[k]);
  s.profile = Object.assign({ name: '', role: '', photo: '' }, s.profile || {});
  return s;
}

// --- dates -----------------------------------------------------------------
// Tasks use UTC dates exactly like the old app so daily/weekly resets agree.
export const todayUTC = () => new Date().toISOString().slice(0, 10);
export function startOfWeekUTC() {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  const day = d.getDay(); d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  return d.toISOString().slice(0, 10);
}
// Everything else (earnings, events, habits) uses local calendar dates.
export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export function weekStart(d = new Date()) {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  const day = x.getDay(); x.setDate(x.getDate() + (day === 0 ? -6 : 1 - day));
  return x;
}
export const monthKey = (d = new Date()) => ymd(d).slice(0, 7);
export const DAY_SHORT = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
export const MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
export const MONTHS_LOC = ['styczniu', 'lutym', 'marcu', 'kwietniu', 'maju', 'czerwcu', 'lipcu', 'sierpniu', 'wrześniu', 'październiku', 'listopadzie', 'grudniu'];
export const MONTHS_GEN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

// --- formatting ------------------------------------------------------------
export const fmtInt = (n) => Math.round(n || 0).toLocaleString('pl-PL');
export const fmtMoney = (n) => (Math.round((n || 0) * 100) / 100).toLocaleString('pl-PL', { maximumFractionDigits: 2 }) + ' zł';
export function fmtShort(n) {
  n = Math.round(n || 0);
  if (Math.abs(n) >= 10000) return Math.round(n / 1000) + 'k';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + 'k';
  return String(n);
}

// --- levels ----------------------------------------------------------------
export const xpForLevel = (n) => 50 * n * (n - 1);
export function levelFromXp(xp) { let l = 1; while (xpForLevel(l + 1) <= xp) l++; return l; }
export function levelProgress(s) {
  const a = xpForLevel(s.level), b = xpForLevel(s.level + 1);
  return { inLevel: s.xp - a, needed: b - a, pct: Math.min(100, ((s.xp - a) / (b - a)) * 100) };
}

// --- tasks -----------------------------------------------------------------
export const TASK_TYPES = { oneoff: 'Jednorazowe', daily: 'Codziennie', weekly: 'Co tydzień' };

export function isTaskDone(t) {
  if (!t.completed) return false;
  if (t.type === 'daily') return (t.lastCompletedAt || '').slice(0, 10) === todayUTC();
  if (t.type === 'weekly') return (t.lastCompletedAt || '').slice(0, 10) >= startOfWeekUTC();
  return true;
}
export function resetRecurring(s) {
  s.tasks.forEach((t) => { if (t.completed && t.type !== 'oneoff' && !isTaskDone(t)) t.completed = false; });
}
export function checkStreakReset(s) {
  if (!s.lastActiveDate) return;
  const diff = Math.floor((new Date(todayUTC()) - new Date(s.lastActiveDate)) / 86400000);
  if (diff >= 2) s.streak = 0;
}
/** Today's agenda: open tasks + tasks closed today. */
export function todaysTasks(s) {
  const t = todayUTC();
  return s.tasks.filter((x) => !x.completed || (x.lastCompletedAt || '').slice(0, 10) === t);
}

export function completeTask(s, id) {
  const task = s.tasks.find((t) => t.id === id);
  if (!task || task.completed) return null;
  const reward = task.coinReward || 0;
  task.completed = true;
  task.lastCompletedAt = new Date().toISOString();
  s.tasksCompleted++;
  s.categoryStats[task.categoryId] = (s.categoryStats[task.categoryId] || 0) + 1;
  if (new Date().getHours() < 7) s.flags = { ...(s.flags || {}), early: true };
  const box = s.tasksCompleted % 5 === 0;
  if (box) s.boxes = (s.boxes || 0) + 1;
  const r = awardCoins(s, reward);
  return { ...r, reward: r.gained, box };
}

/** Coins + equal XP, daily history, streak and level. Shared by tasks and focus. */
export function awardCoins(s, n) {
  if (s.boostUntil && s.boostUntil > Date.now()) n *= 2;
  s.coins += n; s.totalCoinsEarned += n; s.xp += n;
  const t = todayUTC();
  let h = s.history.find((x) => x.date === t);
  if (!h) { h = { date: t, coins: 0 }; s.history.push(h); }
  h.coins += n;
  if (s.history.length > 400) s.history = s.history.slice(-400);
  if (s.lastActiveDate !== t) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.streak = s.lastActiveDate === y.toISOString().slice(0, 10) ? (s.streak || 0) + 1 : 1;
    s.lastActiveDate = t;
    if (s.streak > (s.bestStreak || 0)) s.bestStreak = s.streak;
  }
  const prev = s.level;
  s.level = levelFromXp(s.xp);
  return { leveledUp: s.level > prev, level: s.level, gained: n, boosted: !!(s.boostUntil && s.boostUntil > Date.now()) };
}

/** 1 coin per 5 full minutes of a finished focus session. */
export const focusReward = (minutes) => Math.floor(minutes / 5);

// --- money -----------------------------------------------------------------
export const SOURCE_PRESETS = ['Praca', 'Freelance', 'Korepetycje', 'Sprzedaż', 'Prezent', 'Inwestycje', 'Inne'];
export const allSources = (s) => [...SOURCE_PRESETS.filter((p) => p !== 'Inne'), ...(s.moneySources || []).map((x) => x.name), 'Inne'];
export const sumMonth = (s, key = monthKey()) => s.earnings.filter((e) => (e.date || '').startsWith(key)).reduce((a, e) => a + (e.amount || 0), 0);
export const sumRange = (s, from, to) => s.earnings.filter((e) => e.date >= from && e.date <= to).reduce((a, e) => a + (e.amount || 0), 0);

export function addEarning(s, { amount, note, source, date }) {
  s.earnings.push({ id: uid(), amount, note, source, date, createdAt: new Date().toISOString() });
  const mk = monthKey();
  if (s.moneyGoal > 0 && date.startsWith(mk) && s.goalHitMonth !== mk && sumMonth(s, mk) >= s.moneyGoal) {
    s.goalHitMonth = mk; s.goalsHitTotal = (s.goalsHitTotal || 0) + 1;
    return { goalHit: true };
  }
  return { goalHit: false };
}

// --- focus / habits ----------------------------------------------------------
export function focusMinutesInRange(s, from, to) {
  return (s.focusSessions || []).filter((f) => f.date >= from && f.date <= to).reduce((a, f) => a + (f.minutes || 0), 0);
}
export function habitsTodayPct(s) {
  if (!s.habits.length) return 0;
  const t = ymd();
  return (s.habits.filter((h) => h.log?.[t]).length / s.habits.length) * 100;
}
export function habitStreak(h) {
  let n = 0; let d = new Date();
  if (!h.log?.[ymd(d)]) d = addDays(d, -1);
  while (h.log?.[ymd(d)]) { n++; d = addDays(d, -1); }
  return n;
}

// --- achievements (same ids as the old app) ----------------------------------
const totalEarned = (s) => (s.earnings || []).reduce((a, e) => a + (e.amount || 0), 0);
export const ACHIEVEMENTS = [
  { id: 'first_task', name: 'Pierwszy krok', desc: 'Zrób pierwszy task', check: (s) => s.tasksCompleted >= 1 },
  { id: 'tasks_10', name: 'Rozkręcasz się', desc: '10 tasków', check: (s) => s.tasksCompleted >= 10 },
  { id: 'tasks_50', name: 'Maszyna', desc: '50 tasków', check: (s) => s.tasksCompleted >= 50 },
  { id: 'tasks_100', name: 'Setka', desc: '100 tasków', check: (s) => s.tasksCompleted >= 100 },
  { id: 'tasks_500', name: 'Król', desc: '500 tasków', check: (s) => s.tasksCompleted >= 500 },
  { id: 'coins_100', name: 'Pierwsza setka', desc: '100 monet', check: (s) => s.totalCoinsEarned >= 100 },
  { id: 'coins_1k', name: 'Tysiąc', desc: '1 000 monet', check: (s) => s.totalCoinsEarned >= 1000 },
  { id: 'coins_10k', name: 'Dziesięć tysi', desc: '10 000 monet', check: (s) => s.totalCoinsEarned >= 10000 },
  { id: 'streak_3', name: 'Trzy dni', desc: '3 dni z rzędu', check: (s) => s.streak >= 3 || s.bestStreak >= 3 },
  { id: 'streak_7', name: 'Tydzień', desc: '7 dni z rzędu', check: (s) => s.streak >= 7 || s.bestStreak >= 7 },
  { id: 'streak_30', name: 'Miesiąc', desc: '30 dni z rzędu', check: (s) => s.streak >= 30 || s.bestStreak >= 30 },
  { id: 'streak_100', name: 'Setka dni', desc: '100 dni z rzędu', check: (s) => s.bestStreak >= 100 },
  { id: 'level_5', name: 'Level 5', desc: 'Osiągnij level 5', check: (s) => s.level >= 5 },
  { id: 'level_10', name: 'Level 10', desc: 'Osiągnij level 10', check: (s) => s.level >= 10 },
  { id: 'level_25', name: 'Level 25', desc: 'Osiągnij level 25', check: (s) => s.level >= 25 },
  { id: 'first_buy', name: 'Wydatek', desc: 'Kup coś w sklepie', check: (s) => s.totalCoinsSpent >= 1 },
  { id: 'spent_500', name: 'Wydany 500', desc: 'Wydaj 500 monet', check: (s) => s.totalCoinsSpent >= 500 },
  { id: 'rich', name: 'Bogacz', desc: '5 000 monet na koncie', check: (s) => s.coins >= 5000 },
  { id: 'cash_first', name: 'Pierwszy hajs', desc: 'Dodaj pierwszy zarobek', check: (s) => (s.earnings || []).length >= 1 },
  { id: 'cash_1k', name: 'Pierwszy tysiąc', desc: 'Zarób łącznie 1 000 zł', check: (s) => totalEarned(s) >= 1000 },
  { id: 'cash_10k', name: 'Pięciocyfrowo', desc: 'Zarób łącznie 10 000 zł', check: (s) => totalEarned(s) >= 10000 },
  { id: 'goal_first', name: 'Cel zaliczony', desc: 'Osiągnij cel miesięczny', check: (s) => (s.goalsHitTotal || 0) >= 1 },
  { id: 'goal_6', name: 'Snajper', desc: 'Zalicz cel w 6 miesiącach', check: (s) => (s.goalsHitTotal || 0) >= 6 },
];
export function unlockAchievements(s) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements[a.id] && a.check(s)) { s.achievements[a.id] = { unlockedAt: new Date().toISOString() }; fresh.push(a); }
  }
  return fresh;
}

// --- calendar ---------------------------------------------------------------
export const REPEATS = [
  { value: 'none', label: 'Jednorazowo' },
  { value: 'daily', label: 'Codziennie' },
  { value: 'weekdays', label: 'Pn–Pt' },
  { value: 'weekly', label: 'Co tydzień' },
];
const dowOf = (ds) => new Date(ds + 'T12:00').getDay(); // 0 = Sunday

/** Does a (possibly repeating) event happen on day `ds`? */
export function occursOn(ev, ds) {
  if (ds < ev.date || (ev.skip || []).includes(ds)) return false;
  switch (ev.repeat) {
    case 'daily': return true;
    case 'weekdays': { const d = dowOf(ds); return d >= 1 && d <= 5; }
    case 'weekly': return dowOf(ds) === dowOf(ev.date);
    default: return ds === ev.date;
  }
}

/** Expand events into concrete occurrences between two 'YYYY-MM-DD' days (inclusive). */
export function eventsInRange(s, from, to) {
  const out = [];
  for (let d = new Date(from + 'T12:00'); ymd(d) <= to; d = addDays(d, 1)) {
    const ds = ymd(d);
    for (const ev of s.events || []) if (occursOn(ev, ds)) out.push({ ...ev, date: ds, seriesDate: ev.date, key: `${ev.id}@${ds}` });
  }
  return out.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`));
}

const toMinutes = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };

/** Side-by-side layout for one day's timed items: adds {col, cols}. */
export function layoutDay(items) {
  const sorted = [...items].sort((a, b) => toMinutes(a.start) - toMinutes(b.start) || toMinutes(b.end) - toMinutes(a.end));
  const out = []; let cluster = []; let clusterEnd = -1;
  const flush = () => {
    const ends = []; // end minute per column
    cluster.forEach((it) => {
      let c = ends.findIndex((e) => e <= toMinutes(it.start));
      if (c === -1) { c = ends.length; ends.push(0); }
      ends[c] = Math.max(toMinutes(it.end), toMinutes(it.start) + 20);
      it.col = c;
    });
    cluster.forEach((it) => { it.cols = ends.length; out.push(it); });
    cluster = []; clusterEnd = -1;
  };
  sorted.forEach((raw) => {
    const it = { ...raw };
    if (cluster.length && toMinutes(it.start) >= clusterEnd) flush();
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, toMinutes(it.end), toMinutes(it.start) + 20);
  });
  if (cluster.length) flush();
  return out;
}
