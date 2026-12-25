import { ProfileCard, MoneyCard, FocusCard, GoalCard, TodayTasksCard } from '../components/cards';
import { SideAccordion, WeekCalendar } from '../components/cards2';
import { HabitGarden } from '../components/wow3';

// Bento layout mirroring the reference: 4 columns on desktop, the dark task list
// spans two rows on the right. On phones the most actionable cards come first.
export default function Dashboard({ go }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1.12fr_1.12fr_1.08fr]">
      <div className="order-4 md:order-none"><ProfileCard delay={0.02} /></div>
      <div className="order-2 md:order-none"><MoneyCard delay={0.06} go={go} /></div>
      <div className="order-3 md:order-none"><FocusCard delay={0.1} /></div>
      <div className="order-1 flex flex-col gap-4 md:order-none lg:row-span-2">
        <GoalCard delay={0.14} />
        <TodayTasksCard delay={0.18} go={go} className="flex-1" />
      </div>
      <div className="order-6 md:order-none"><SideAccordion delay={0.22} go={go} /></div>
      <div className="order-5 min-w-0 md:order-none md:col-span-2"><WeekCalendar delay={0.26} /></div>
      <div className="order-7 min-w-0 md:col-span-2 lg:col-span-4"><HabitGarden delay={0.3} /></div>
    </div>
  );
}
