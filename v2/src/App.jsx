import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GearSix, Bell, SignOut, CloudSlash } from '@phosphor-icons/react';
import { useStore, logout } from './lib/store';
import { Toasts, Skeleton, IconBtn, spring } from './components/ui';
import { ModalsProvider, useModals } from './components/Modals';
import { CoinPops } from './components/fx';
import Login from './components/Login';
import { Logo } from './components/Logo';
import Hero from './components/Hero';
import Dashboard from './pages/Dashboard';
import TasksPage from './pages/TasksPage';
import MoneyPage from './pages/MoneyPage';
import CalendarPage from './pages/CalendarPage';
import RewardsPage from './pages/RewardsPage';
import { ACHIEVEMENTS } from './lib/logic';

const PAGES = [
  { id: 'pulpit', label: 'Pulpit' },
  { id: 'zadania', label: 'Zadania' },
  { id: 'kasa', label: 'Kasa' },
  { id: 'kalendarz', label: 'Kalendarz' },
  { id: 'nagrody', label: 'Nagrody' },
];
const pageFromHash = () => {
  const h = location.hash.slice(1);
  return PAGES.some((p) => p.id === h) ? h : 'pulpit';
};

export default function App() {
  const { user, state, toasts } = useStore();
  if (user === undefined) return <Boot />;
  if (!user) return (<><Login /><Toasts toasts={toasts} /></>);
  if (!state) return <Boot />;
  return (
    <ModalsProvider>
      <Shell />
      <Toasts toasts={toasts} />
      <CoinPops />
    </ModalsProvider>
  );
}

function Boot() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-4 p-4 md:p-8" aria-busy="true">
      <Skeleton className="h-12 w-full !rounded-full" />
      <Skeleton className="h-28 w-2/3" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}
      </div>
    </div>
  );
}

function Shell() {
  const { state, saveError } = useStore();
  const { open } = useModals();
  const [page, setPage] = useState(pageFromHash);
  useEffect(() => {
    const f = () => setPage(pageFromHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const go = (id) => { location.hash = id; setPage(id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col gap-6 px-3 pt-3 pb-10 sm:px-5 md:px-8 md:pt-6">
      <header className="flex items-center gap-2 md:gap-3">
        <button onClick={() => go('pulpit')} aria-label="Pulpit — strona główna" className="hidden h-10 shrink-0 items-center rounded-full border border-ink/25 pr-4 pl-3 text-[17px] transition hover:bg-white/50 sm:flex">
          <Logo />
        </button>
        <nav className="no-scrollbar flex min-w-0 flex-1 items-center sm:mx-auto sm:flex-none gap-1 overflow-x-auto rounded-full bg-white/55 p-1 backdrop-blur" aria-label="Sekcje">
          {PAGES.map((p) => (
            <button key={p.id} onClick={() => go(p.id)} className="relative h-8 shrink-0 rounded-full px-3.5 text-[13px] transition-colors">
              {page === p.id && <motion.span layoutId="navpill" transition={spring} className="absolute inset-0 rounded-full bg-ink" />}
              <span className={`relative ${page === p.id ? 'text-white' : 'text-ink/75 hover:text-ink'}`}>{p.label}</span>
            </button>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          {saveError && <span title="Błąd zapisu — sprawdź połączenie" className="grid size-9 place-items-center rounded-full bg-rose/15 text-rose"><CloudSlash size={16} /></span>}
          <button onClick={() => open('settings')} className="hidden h-9 items-center gap-2 rounded-full bg-white/85 px-3.5 text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition hover:bg-white sm:flex">
            <GearSix size={16} /> Ustawienia
          </button>
          <IconBtn label="Osiągnięcia" onClick={() => go('nagrody')} className="relative">
            <Bell size={16} />
            {unlocked > 0 && <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-sun px-1 text-[10px] font-medium">{unlocked}</span>}
          </IconBtn>
          <IconBtn label="Wyloguj" onClick={logout}><SignOut size={16} /></IconBtn>
        </div>
      </header>

      <Hero />

      <AnimatePresence mode="wait">
        <motion.main key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          {page === 'pulpit' && <Dashboard go={go} />}
          {page === 'zadania' && <TasksPage />}
          {page === 'kasa' && <MoneyPage />}
          {page === 'kalendarz' && <CalendarPage />}
          {page === 'nagrody' && <RewardsPage />}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}
