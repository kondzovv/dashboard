import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Check, PencilSimple, Broom, X, ListChecks } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { sfx } from '../lib/sfx';
import { Card, Button, Empty, spring } from '../components/ui';
import { popFrom } from '../components/fx';
import { completeTask, TASK_TYPES, fmtInt } from '../lib/logic';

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

  const finish = (task, el) => {
    const res = mutate((s) => completeTask(s, task.id));
    if (!res) return;
    popFrom(el, `+${res.reward}`);
    res.reward >= 30 ? sfx.big(state) : sfx.coin(state);
    if (res.leveledUp) { sfx.levelUp(state); pushToast(`Level ${res.level}`, 'Awans! Tak trzymaj', 'gold'); }
  };
  const removeCat = (id) => mutate((s) => { s.categories = s.categories.filter((c) => c.id !== id); });

  const row = (t) => {
    const c = cat(t.categoryId);
    return (
      <motion.div key={t.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={spring}
        className="glass flex items-center gap-3 rounded-[1.4rem] p-2.5 pr-3">
        <button disabled={t.completed} onClick={(e) => finish(t, e.currentTarget)} aria-label="Zrobione"
          className={`grid size-10 shrink-0 place-items-center rounded-full transition active:scale-90 ${t.completed ? 'bg-sun' : 'border border-ink/15 bg-white/50 hover:bg-white'}`}>
          {t.completed && <Check size={16} weight="bold" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`truncate text-[15px] ${t.completed ? 'text-ink/40 line-through' : ''}`}>{t.title}</p>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-mute">
            {c && <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: c.color }} />{c.name}</span>}
            {t.type !== 'oneoff' && <span className="rounded-full bg-ink/[0.06] px-2 py-0.5">{TASK_TYPES[t.type]}</span>}
          </div>
        </div>
        <span className="rounded-full bg-sun-soft px-2.5 py-1 text-xs num">+{fmtInt(t.coinReward)}</span>
        <button onClick={() => open('task', t)} aria-label="Edytuj" className="grid size-8 place-items-center rounded-full text-ink/50 hover:bg-white hover:text-ink"><PencilSimple size={15} /></button>
      </motion.div>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {[{ id: 'all', name: `Wszystkie · ${state.tasks.filter((t) => !t.completed).length}` }, ...state.categories].map((c) => (
            <button key={c.id} onClick={() => setFilter(c.id)}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[13px] transition ${filter === c.id ? 'bg-ink text-white' : 'bg-white/70 hover:bg-white'}`}>
              {c.color && <span className="size-2 rounded-full" style={{ background: c.color }} />}{c.name}
            </button>
          ))}
        </div>
        {todo.length === 0 && done.length === 0 ? (
          <Card className="p-6"><Empty icon={<ListChecks size={18} />} title="Brak zadań" sub="Dodaj zadanie i zdobywaj monety za jego wykonanie." action={<Button className="mt-2" onClick={() => open('task')}><Plus size={16} /> Dodaj zadanie</Button>} /></Card>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <AnimatePresence initial={false}>{todo.map(row)}</AnimatePresence>
              {todo.length === 0 && <p className="py-4 text-center text-sm text-mute">Wszystko zrobione. Serio.</p>}
            </div>
            {done.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="mt-2 px-1 text-xs tracking-wide text-mute uppercase">Zrobione</h3>
                <AnimatePresence initial={false}>{done.map(row)}</AnimatePresence>
              </div>
            )}
          </>
        )}
      </div>

      <aside className="flex flex-col gap-4">
        <Button onClick={() => open('task')} className="h-12"><Plus size={16} /> Nowe zadanie</Button>
        <Card className="p-5" delay={0.05}>
          <div className="flex items-center justify-between">
            <h2 className="text-[1.05rem] font-medium tracking-tight">Kategorie</h2>
            <button onClick={() => setManage(!manage)} className="text-xs text-mute hover:text-ink">{manage ? 'Gotowe' : 'Edytuj'}</button>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {state.categories.length === 0 && <p className="text-xs text-mute">Kategorie dodasz przy tworzeniu zadania.</p>}
            {state.categories.map((c) => (
              <div key={c.id} className="flex items-center gap-2.5 text-sm">
                <span className="size-2.5 rounded-full" style={{ background: c.color }} />
                <span className="flex-1 truncate">{c.name}</span>
                <span className="text-xs text-mute num">{state.categoryStats[c.id] || 0} zrob.</span>
                {manage && <button onClick={() => removeCat(c.id)} aria-label="Usuń kategorię" className="grid size-6 place-items-center rounded-full text-rose hover:bg-rose/10"><X size={12} /></button>}
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5" delay={0.1}>
          <h2 className="text-[1.05rem] font-medium tracking-tight">Statystyki</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            {[['Zrobione łącznie', state.tasksCompleted], ['Najlepsza seria', `${state.bestStreak || 0} d`], ['Monety zdobyte', fmtInt(state.totalCoinsEarned)], ['Monety wydane', fmtInt(state.totalCoinsSpent)]].map(([k, v]) => (
              <div key={k}><dt className="text-[11px] text-mute">{k}</dt><dd className="num text-2xl font-light">{v}</dd></div>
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
