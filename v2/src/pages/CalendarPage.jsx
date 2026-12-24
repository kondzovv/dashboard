import { CalendarBlank } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { WeekCalendar } from '../components/cards2';
import { Card, Empty } from '../components/ui';
import { ymd, addDays, MONTHS_GEN, DAY_SHORT, eventsInRange } from '../lib/logic';

const nice = (ds) => {
  const d = new Date(ds + 'T12:00');
  if (ds === ymd()) return 'Dziś';
  return `${DAY_SHORT[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
};

export default function CalendarPage() {
  const { state } = useStore();
  const { open } = useModals();
  const t = ymd();
  const nowHm = new Date().toTimeString().slice(0, 5);
  // One row per series: the next occurrence only.
  const seen = new Set();
  const upcoming = eventsInRange(state, t, ymd(addDays(new Date(), 30)))
    .filter((e) => (e.date > t || e.end > nowHm) && !seen.has(e.id) && seen.add(e.id)).slice(0, 10);
  const dueTasks = state.tasks.filter((x) => x.dueDate && !x.completed).sort((a, b) => `${a.dueDate}${a.dueTime || ''}`.localeCompare(`${b.dueDate}${b.dueTime || ''}`)).slice(0, 8);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      <WeekCalendar big />
      <Card className="p-5" delay={0.08}>
        <h2 className="text-[1.05rem] font-medium tracking-tight">Nadchodzące</h2>
        {upcoming.length === 0 ? (
          <Empty icon={<CalendarBlank size={18} />} title="Nic zaplanowanego" sub="Kliknij w siatkę kalendarza, żeby dodać wydarzenie." />
        ) : (
          <div className="mt-3 flex flex-col">
            {upcoming.map((e, i) => (
              <button key={e.key} onClick={() => open('event', { ...state.events.find((x) => x.id === e.id), occDate: e.date })} className={`flex items-center gap-3 py-3 text-left ${i ? 'border-t border-line' : ''}`}>
                <span className={`h-9 w-1 rounded-full ${i === 0 ? 'bg-ink' : 'bg-sun'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{e.title}</span>
                  <span className="block text-xs text-mute num">{nice(e.date)} · {e.start}–{e.end}{e.repeat && e.repeat !== 'none' ? ' · powtarza się' : ''}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {dueTasks.length > 0 && (
          <>
            <h2 className="mt-6 text-[1.05rem] font-medium tracking-tight">Terminy zadań</h2>
            <div className="mt-2 flex flex-col">
              {dueTasks.map((x, i) => (
                <button key={x.id} onClick={() => open('task', x)} className={`flex items-center gap-3 py-3 text-left ${i ? 'border-t border-line' : ''}`}>
                  <span className={`h-9 w-1 rounded-full border border-dashed ${x.dueDate < t ? 'border-rose bg-rose/30' : 'border-sun-deep bg-sun-soft'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{x.title}</span>
                    <span className={`block text-xs num ${x.dueDate < t ? 'text-rose' : 'text-mute'}`}>{x.dueDate < t ? 'Po terminie · ' : ''}{nice(x.dueDate)}{x.dueTime ? ` · ${x.dueTime}` : ''}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
