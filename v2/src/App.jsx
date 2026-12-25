import { lazy, Suspense, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GearSix, Trophy, SignOut, CloudSlash, House, ListChecks, Wallet, CalendarBlank, DotsThreeOutline, Gift, ChartBar, CaretRight } from '@phosphor-icons/react';
import { useStore, logout } from './lib/store';
import { Toasts, Skeleton, IconBtn, Modal, spring } from './components/ui';
import { ModalsProvider, useModals } from './components/Modals';
import { CoinPops } from './components/fx';
import { sfx } from './lib/sfx';
import { Celebrations } from './components/celebrate';
import { LiveGlass, Intro } from './components/wow';
import { FocusIsland, LevelUp, Wrapped, PullToRefresh } from './components/wow2';
import { FocusNight, BoxOpener, BoxButton } from './components/wow3';
import Login from './components/Login';
import { Logo } from './components/Logo';
import Hero from './components/Hero';
import Dashboard from './pages/Dashboard';
import { ACHIEVEMENTS } from './lib/logic';

// Pages other than the dashboard load on demand.
const TasksPage = lazy(() => import('./pages/TasksPage'));
const MoneyPage = lazy(() => import('./pages/MoneyPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const RewardsPage = lazy(() => import('./pages/RewardsPage'));
const StatsPage = lazy(() => import('./pages/StatsPage'));

const PAGES = [
  { id: 'pulpit', label: 'Pulpit', icon: House },
  { id: 'zadania', label: 'Zadania', icon: ListChecks },
  { id: 'kasa', label: 'Kasa', icon: Wallet },
  { id: 'kalendarz', label: 'Kalendarz', icon: CalendarBlank },
  { id: 'nagrody', label: 'Nagrody', icon: Gift, more: true },
  { id: 'statystyki', label: 'Statystyki', icon: ChartBar, more: true },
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
      <Celebrations />
      <LiveGlass />
      <FocusIsland />
      <LevelUp />
      <Wrapped />
      <PullToRefresh />
      <FocusNight />
      <BoxOpener />
      <Intro name={state.profile?.name?.split(' ')[0] || ''} />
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

function PageFallback() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]" aria-busy="true">
      <Skeleton className="h-96" /><Skeleton className="h-64" />
    </div>
  );
}

function Shell() {
  const { state, saveError } = useStore();
  const { open } = useModals();
  const [page, setPage] = useState(pageFromHash);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const f = () => setPage(pageFromHash());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const go = (id) => { if (id !== page) sfx.nav(state); location.hash = id; setPage(id); setMore(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  const skyPick = state.settings?.sky && (state.skies || []).includes(state.settings.sky) ? state.settings.sky : null;
  useEffect(() => { window.dispatchEvent(new CustomEvent('sky-pref', { detail: { pick: skyPick, closed: state.dayClosed } })); }, [skyPick, state.dayClosed]);
  const inMore = PAGES.find((p) => p.id === page)?.more;

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1440px] flex-col gap-6 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-12 md:gap-8 md:px-8 md:pt-6">
      <header className="flex h-10 items-center gap-2 md:gap-3">
        <button onClick={() => go('pulpit')} aria-label="Pulpit — strona główna" className="on-sky flex h-10 shrink-0 items-center rounded-[10px] pr-2 text-[17px] transition-opacity duration-150 hover:opacity-70">
          <Logo />
        </button>
        <nav className="lg no-scrollbar mx-auto hidden min-w-0 items-center gap-0.5 overflow-x-auto rounded-xl border border-line bg-raised/70 p-1 sm:flex" aria-label="Sekcje">
          {PAGES.map((p) => (
            <button key={p.id} onClick={() => go(p.id)} aria-current={page === p.id ? 'page' : undefined} className="relative h-8 shrink-0 rounded-lg px-3 text-[13px] transition-colors duration-150">
              {page === p.id && <motion.span layoutId="navpill" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="lg-lens absolute inset-0 rounded-lg border border-line bg-card shadow-[var(--shadow-card)]" />}
              <span className={`relative ${page === p.id ? 'font-medium text-ink' : 'text-sub hover:text-ink'}`}>{p.label}</span>
            </button>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
          {saveError && <span title="Błąd zapisu — sprawdź połączenie" className="grid size-9 place-items-center rounded-[10px] bg-rose/10 text-rose"><CloudSlash size={16} /></span>}
          <button onClick={() => open('settings')} className="lg hidden h-9 items-center gap-2 rounded-[10px] border border-line bg-card px-3 text-[13px] text-sub transition-colors duration-150 hover:bg-raised hover:text-ink sm:flex">
            <GearSix size={16} /> Ustawienia
          </button>
          <IconBtn label="Ustawienia" onClick={() => open('settings')} className="sm:!hidden"><GearSix size={16} /></IconBtn>
          <BoxButton />
          <button onClick={() => go('nagrody')} aria-label={`Osiągnięcia: ${unlocked} z ${ACHIEVEMENTS.length}`} title="Osiągnięcia"
            className="lg flex h-9 items-center gap-2 rounded-[10px] border border-line bg-card px-2.5 text-sub transition-colors duration-150 hover:bg-raised hover:text-ink">
            <Trophy size={16} />
            <span className="num text-xs"><span className="text-ink">{unlocked}</span><span className="hidden sm:inline">/{ACHIEVEMENTS.length}</span></span>
          </button>
          <IconBtn label="Wyloguj" onClick={logout} className="!hidden sm:!grid"><SignOut size={16} /></IconBtn>
        </div>
      </header>

      {/* On phones the big header only shows on the dashboard, other pages get straight to content. */}
      <div className={page === 'pulpit' ? '' : 'hidden sm:block'}><Hero /></div>

      <AnimatePresence mode="wait">
        <motion.main key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          <Suspense fallback={<PageFallback />}>
            {page === 'pulpit' && <Dashboard go={go} />}
            {page === 'zadania' && <TasksPage />}
            {page === 'kasa' && <MoneyPage />}
            {page === 'kalendarz' && <CalendarPage />}
            {page === 'nagrody' && <RewardsPage />}
            {page === 'statystyki' && <StatsPage />}
          </Suspense>
        </motion.main>
      </AnimatePresence>

      <BottomBar page={page} inMore={inMore} go={go} onMore={() => setMore(true)} />
      <Modal open={more} onClose={() => setMore(false)} title="Więcej">
        <div className="mb-4 flex flex-col">
          {PAGES.filter((p) => p.more).map((p) => (
            <SheetRow key={p.id} icon={<p.icon size={18} />} label={p.label} active={page === p.id} onClick={() => go(p.id)} />
          ))}
          <SheetRow icon={<GearSix size={18} />} label="Ustawienia" onClick={() => { setMore(false); open('settings'); }} />
        </div>
      </Modal>
    </div>
  );
}

function SheetRow({ icon, label, active, onClick }) {
  return (
    <button onClick={onClick} className={`flex h-14 items-center gap-3 border-b border-line px-1 text-left text-[15px] last:border-0 ${active ? 'font-medium' : ''}`}>
      <span className={`grid size-9 place-items-center rounded-[10px] ${active ? 'bg-ink text-white' : 'bg-raised text-sub'}`}>{icon}</span>
      <span className="flex-1">{label}</span>
      <CaretRight size={16} className="text-mute" />
    </button>
  );
}

/** Phone navigation: thumb-reachable, clears the home indicator. */
function BottomBar({ page, inMore, go, onMore }) {
  const items = [...PAGES.filter((p) => !p.more), { id: '__more', label: 'Więcej', icon: DotsThreeOutline }];
  return (
    <nav aria-label="Sekcje" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 sm:hidden">
      <div className="lg lg-bar flex items-center justify-between rounded-2xl border border-line bg-card p-1.5 shadow-[var(--shadow-pop)] [:root[data-theme=glass]_&]:rounded-full">
        {items.map((p) => {
          const active = p.id === '__more' ? inMore : page === p.id;
          const Icon = p.icon;
          return (
            <button key={p.id} onClick={() => (p.id === '__more' ? onMore() : go(p.id))} aria-current={active ? 'page' : undefined}
              className="relative flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] transition-transform duration-150 active:scale-[0.97]">
              {active && <motion.span layoutId="bottompill" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="lg-lens absolute inset-0 rounded-xl bg-raised [:root[data-theme=glass]_&]:rounded-full" />}
              <Icon size={18} weight={active ? 'fill' : 'regular'} className={`relative ${active ? 'text-ink' : 'text-mute'}`} />
              <span className={`relative ${active ? 'font-medium text-ink' : 'text-mute'}`}>{p.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
