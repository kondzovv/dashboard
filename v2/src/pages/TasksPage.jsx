import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Check, PencilSimple, Broom, X, ListChecks } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { Card, Button, Empty, Horizon, spring } from '../components/ui';
import { finishTask } from '../components/celebrate';
import { TASK_TYPES, fmtInt } from '../lib/logic';

export default function TasksPage() {
  const { state, mutate, pushToast } = useStore();
  const { open } = useModals();
  const [filter, setFilter] = useState('all');
  const [manage, setManage] = useState(false);
  const cat = (id) => state.categories.find((c) => c.id === id);
  const inFilter = (t) => filter === 'all' || t.categoryId === filter;
  const todo = state.tasks.filter((t) => !t.completed && inFilter(t));
  const done = state.tasks.filter((t) => t.completed && inFilter(t));
  const doneOneoff = state.tasks.filter((t) => t.completed && t.type === 'oneoff').length;

  const finish = (task, el) => finishTask({ mutate, state, pushToast }, task, el);
  const removeCat = (id) => mutate((s) => { s.categories = s.categories.filter((c) => c.id !== id); });

  const row = (t) => {
    const c = cat(t.categoryId);
    return (
      <motion.div key={t.id} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={spring}
        className="group flex min-h-16 items-center gap-4 border-b border-line px-4 py-3 last:border-0">
        <button disabled={t.completed} onClick={(e) => finish(t, e.currentTarget)} aria-label={t.completed ? 'Zrobione' : 'Oznacz jako zrobione'}
          className={`grid size-8 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.94] ${t.completed ? 'bg-sun' : 'border border-ink/20 hover:bg-raised'}`}>
          {t.completed && <Check size={16} weight="bold" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`truncate text-[15px] ${t.completed ? 'text-mute line-through' : ''}`}>{t.title}</p>
          <p className="mt-0.5 flex items-center gap-2 text-[13px] text-mute">
            {c && <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: c.color }} />{c.name}</span>}
            {t.type !== 'oneoff' && <span>· {TASK_TYPES[t.type]}</span>}
            {t.dueDate && <span className="num text-xs">· {t.dueDate.slice(8)}.{t.dueDate.slice(5, 7)}{t.dueTime ? ` ${t.dueTime}` : ''}</span>}
          </p>
        </div>
        <span className={`num text-[13px] ${t.completed ? 'text-sun-ink' : 'text-sub'}`}>+{fmtInt(t.coinReward)}</span>
        <button onClick={() => open('task', t)} aria-label="Edytuj" className="grid size-8 place-items-center rounded-lg text-mute transition-colors duration-150 hover:bg-raised hover:text-ink"><PencilSimple size={16} /></button>
      </motion.div>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          {[{ id: 'all', name: `Wszystkie ${state.tasks.filter((t) => !t.completed).length}` }, ...state.categories].map((c) => (
            <button key={c.id} onClick={() => setFilter(c.id)}
              className={`flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 text-[13px] transition-colors duration-150 ${filter === c.id ? 'bg-ink text-white' : 'border border-line bg-card text-sub hover:bg-raised hover:text-ink'}`}>
              {c.color && <span className="size-2 rounded-full" style={{ background: c.color }} />}{c.name}
            </button>
          ))}
        </div>
        {todo.length === 0 && done.length === 0 ? (
          <Card className="p-6"><Empty icon={<ListChecks size={18} />} title="Brak zadań" sub="Dodaj zadanie i zdobywaj monety za jego wykonanie" action={<Button className="mt-2" onClick={() => open('task')}><Plus size={16} /> Dodaj zadanie</Button>} /></Card>
        ) : (
          <>
            <Card className="overflow-hidden">
              <AnimatePresence initial={false}>{todo.map(row)}</AnimatePresence>
              {todo.length === 0 && <p className="flex items-center justify-center gap-2 py-6 text-sm text-sub"><Horizon size={16} className="text-ink" /> Wszystko na dziś zrobione</p>}
            </Card>
            {done.length > 0 && (
              <section>
                <h3 className="mb-2 px-1 text-[13px] text-sub">Zrobione <span className="num text-xs text-mute">{done.length}</span></h3>
                <Card className="overflow-hidden">
                  <AnimatePresence initial={false}>{done.map(row)}</AnimatePresence>
                </Card>
              </section>
            )}
          </>
        )}
      </div>

      <aside className="flex flex-col gap-4">
        <Button onClick={() => open('task')}><Plus size={16} /> Nowe zadanie</Button>
        <Card className="p-5" delay={0.05}>
          <div className="flex items-center justify-between">
            <h2 className="text-[1.05rem] font-medium tracking-tight">Kategorie</h2>
            <button onClick={() => setManage(!manage)} className="text-[13px] text-sub hover:text-ink">{manage ? 'Gotowe' : 'Edytuj'}</button>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {state.categories.length === 0 && <p className="text-[13px] text-mute">Kategorie dodasz przy tworzeniu zadania</p>}
            {state.categories.map((c) => (
              <div key={c.id} className="flex items-center gap-2.5 text-sm">
                <span className="size-2 rounded-full" style={{ background: c.color }} />
                <span className="flex-1 truncate">{c.name}</span>
                <span className="num text-xs text-mute" title="Zrobione">{state.categoryStats[c.id] || 0}</span>
                {manage && <button onClick={() => removeCat(c.id)} aria-label="Usuń kategorię" className="grid size-6 place-items-center rounded-md text-rose hover:bg-rose/10"><X size={14} /></button>}
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5" delay={0.1}>
          <h2 className="text-[1.05rem] font-medium tracking-tight">Statystyki</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            {[['Zrobione łącznie', state.tasksCompleted], ['Najlepsza seria', `${state.bestStreak || 0} dni`], ['Monety zdobyte', fmtInt(state.totalCoinsEarned)], ['Monety wydane', fmtInt(state.totalCoinsSpent)]].map(([k, v]) => (
              <div key={k}><dt className="text-xs text-mute">{k}</dt><dd className="num mt-1 text-2xl">{v}</dd></div>
            ))}
          </dl>
        </Card>
        {doneOneoff > 0 && (
          <Button variant="ghost" onClick={() => mutate((s) => { s.tasks = s.tasks.filter((t) => !(t.completed && t.type === 'oneoff')); })}>
            <Broom size={16} /> Wyczyść zrobione jednorazowe ({doneOneoff})
          </Button>
        )}
      </aside>
    </div>
  );
}
