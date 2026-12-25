// Dev-only sample data (enabled with ?demo in `npm run dev`). Never shipped:
// the import is guarded by import.meta.env.DEV.
import { normalize, ymd, addDays, weekStart, todayUTC } from './logic';

export function demoState() {
  const now = new Date();
  const ws = weekStart();
  const d = (n) => ymd(addDays(now, n));
  const w = (i) => ymd(addDays(ws, i));
  const cats = [
    { id: 'c1', name: 'Zdrowie', color: '#6fbf8e' },
    { id: 'c2', name: 'Nauka', color: '#6c8fd6' },
    { id: 'c3', name: 'Praca', color: '#e2b72c' },
    { id: 'c4', name: 'Dom', color: '#e2735f' },
  ];
  const doneToday = new Date().toISOString();
  const earnings = [];
  for (let m = 0; m < 12; m++) {
    const base = [1820, 2140, 1760, 2480, 2210, 2930, 2650, 3120, 2870, 3340, 3010, 0][m];
    if (!base) continue;
    const dt = new Date(now.getFullYear(), now.getMonth() - 11 + m, 12);
    earnings.push({ id: 'e' + m, amount: base, note: 'Wypłata', source: 'Praca', date: ymd(dt) });
  }
  earnings.push(
    { id: 'x1', amount: 2400, note: 'Wypłata', source: 'Praca', date: w(0) < ymd(new Date(now.getFullYear(), now.getMonth(), 1)) ? d(0) : w(0) },
    { id: 'x2', amount: 180, note: 'Korki z matmy', source: 'Korepetycje', date: w(1) },
    { id: 'x3', amount: 320, note: 'Logo dla kawiarni', source: 'Freelance', date: w(2) },
    { id: 'x4', amount: 95, note: 'Sprzedaż słuchawek', source: 'Sprzedaż', date: w(3) },
    { id: 'x5', amount: 260, note: 'Landing page', source: 'Freelance', date: d(0) },
  );
  return normalize({
    coins: 1240, totalCoinsEarned: 4870, totalCoinsSpent: 3630, xp: 4870, level: 10, streak: 12, bestStreak: 23,
    lastActiveDate: todayUTC(), tasksCompleted: 187,
    history: Array.from({ length: 220 }, (_, i) => ({ date: new Date(Date.now() - (219 - i) * 864e5).toISOString().slice(0, 10), coins: Math.random() < 0.22 ? 0 : [40, 65, 20, 90, 55, 0, 30, 75, 110, 45, 60, 85, 20, 95, 70, 40, 120, 60, 80, 50][i % 20] })),
    categoryStats: { c1: 58, c2: 64, c3: 41, c4: 24 },
    categories: cats,
    tasks: [
      { id: 't1', title: 'Siłownia — nogi', categoryId: 'c1', coinReward: 30, type: 'daily', completed: true, lastCompletedAt: doneToday },
      { id: 't2', title: 'Powtórka z analizy', categoryId: 'c2', coinReward: 20, type: 'daily', completed: true, lastCompletedAt: doneToday },
      { id: 't3', title: 'Wysłać fakturę za logo', categoryId: 'c3', coinReward: 50, type: 'oneoff', completed: false },
      { id: 't4', title: 'Rozdział 4 — Clean Code', categoryId: 'c2', coinReward: 20, type: 'oneoff', completed: false },
      { id: 't7', title: 'Oddać projekt', categoryId: 'c2', coinReward: 50, type: 'oneoff', completed: false, dueDate: w(4), dueTime: null },
      { id: 't8', title: 'Telefon do dentysty', categoryId: 'c1', coinReward: 10, type: 'oneoff', completed: false, dueDate: w(3), dueTime: '12:00' },
      { id: 't5', title: 'Odkurzyć pokój', categoryId: 'c4', coinReward: 10, type: 'weekly', completed: false },
      { id: 't6', title: 'Rozciąganie 15 min', categoryId: 'c1', coinReward: 10, type: 'daily', completed: false },
    ],
    shopItems: [
      { id: 's1', name: 'Odcinek serialu', description: '', price: 150, ownedCount: 9 },
      { id: 's2', name: 'Pizza w piątek', description: 'Bez wyrzutów', price: 600, ownedCount: 2 },
      { id: 's3', name: 'Nowa gra', description: '', price: 2500, ownedCount: 0 },
    ],
    achievements: { first_task: { unlockedAt: '2026-01-02' }, tasks_10: { unlockedAt: '2026-01-09' }, tasks_50: { unlockedAt: '2026-03-01' }, tasks_100: { unlockedAt: '2026-06-01' }, coins_100: { unlockedAt: '2026-01-05' }, coins_1k: { unlockedAt: '2026-02-11' }, streak_3: { unlockedAt: '2026-01-04' }, streak_7: { unlockedAt: '2026-01-10' }, level_5: { unlockedAt: '2026-03-03' }, level_10: { unlockedAt: '2026-11-20' }, first_buy: { unlockedAt: '2026-01-15' }, spent_500: { unlockedAt: '2026-02-01' }, cash_first: { unlockedAt: '2026-01-12' }, cash_1k: { unlockedAt: '2026-01-12' }, cash_10k: { unlockedAt: '2026-06-12' }, goal_first: { unlockedAt: '2026-08-30' } },
    earnings,
    moneyGoal: 4000, goalsHitTotal: 3,
    moneyCharts: [{ id: 'c1', range: 'thisYear', metric: 'source', source: '', title: '' }, { id: 'c2', range: 'last3Months', metric: 'sum', source: 'Freelance', title: '' }],
    moneySources: [{ name: 'YouTube', emoji: '' }],
    profile: { name: 'Alex', role: '', photo: '' },
    focusSessions: [{ id: 'f1', date: w(0), minutes: 50 }, { id: 'f2', date: w(1), minutes: 90 }, { id: 'f3', date: w(2), minutes: 45 }, { id: 'f4', date: w(3), minutes: 120 }, { id: 'f5', date: d(-8), minutes: 75 }, { id: 'f6', date: d(-10), minutes: 25 }, { id: 'f7', date: d(-12), minutes: 100 }],
    events: [
      { id: 'v1', title: 'Wykład — algorytmy', date: w(0), start: '10:00', end: '11:30', note: 'Sala 204' },
      { id: 'v2', title: 'Call z klientem', date: d(0), start: `${String(Math.min(21, now.getHours() + 1)).padStart(2, '0')}:00`, end: `${String(Math.min(22, now.getHours() + 2)).padStart(2, '0')}:00`, note: 'Poprawki logo' },
      { id: 'v3', title: 'Siłownia', date: w(2), start: '17:00', end: '18:30', note: '' },
      { id: 'v4', title: 'Korki — Ola', date: w(4), start: '16:00', end: '17:00', note: '' },
      { id: 'v5', title: 'Kolokwium', date: w(3), start: '08:15', end: '09:45', note: '' },
      { id: 'v6', title: 'Siłownia', date: w(0), start: '18:00', end: '19:30', note: '', repeat: 'weekdays', skip: [] },
      { id: 'v7', title: 'Konsultacje', date: w(3), start: '09:00', end: '10:00', note: 'online' },
    ],
    habits: [
      { id: 'h1', name: '2 litry wody', log: { [d(0)]: true, [d(-1)]: true, [d(-2)]: true, [d(-3)]: true, [d(-5)]: true } },
      { id: 'h2', name: 'Bez telefonu do 9:00', log: { [d(-1)]: true, [d(-2)]: true, [d(-4)]: true } },
      { id: 'h3', name: '10 min czytania', log: { [d(0)]: true, [d(-1)]: true, [d(-2)]: true, [d(-3)]: true, [d(-4)]: true, [d(-5)]: true, [d(-6)]: true } },
      { id: 'h4', name: 'Medytacja', log: Object.fromEntries(Array.from({ length: 34 }, (_, i) => [d(-i), true])) },
      { id: 'h5', name: 'Spacer 30 min', log: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [d(-i - 1), true])) },
      { id: 'h6', name: 'Angielski', log: { [d(-6)]: true, [d(-7)]: true, [d(-9)]: true } },
    ],
    boxes: 3,
    cardSkins: ['aurora'],
    skies: ['lavender', 'ocean'],
    flags: { early: true },
  });
}
