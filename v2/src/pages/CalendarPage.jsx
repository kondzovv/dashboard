import { CalendarBlank } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { WeekCalendar } from '../components/cards2';
import { Card, Empty } from '../components/ui';
import { ymd, MONTHS_GEN, DAY_SHORT } from '../lib/logic';

const nice = (ds) => {
  const d = new Date(ds + 'T12:00');
  if (ds === ymd()) return 'Dziś';
  return `${DAY_SHORT[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
};

export default function CalendarPage() {
  const { state } = useStore();
  const { open } = useModals();
  const t = ymd();
  const upcoming = [...state.events].filter((e) => e.date >= t).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)).slice(0, 12);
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
              <button key={e.id} onClick={() => open('event', e)} className={`flex items-center gap-3 py-3 text-left ${i ? 'border-t border-line' : ''}`}>
                <span className={`h-9 w-1 rounded-full ${i === 0 ? 'bg-ink' : 'bg-sun'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{e.title}</span>
                  <span className="block text-xs text-mute num">{nice(e.date)} · {e.start}–{e.end}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
