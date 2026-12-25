import { motion } from 'motion/react';
import { Plus, ShoppingBag, Lock, Trophy, PencilSimple } from '@phosphor-icons/react';
import { useStore } from '../lib/store';
import { useModals } from '../components/Modals';
import { buyItem } from '../components/cards2';
import { Wallet } from '../components/wow3';
import { Card, Button, Empty, spring } from '../components/ui';
import { ACHIEVEMENTS, fmtInt } from '../lib/logic';

export default function RewardsPage() {
  const { state, mutate, pushToast } = useStore();
  const { open } = useModals();
  const items = [...state.shopItems].sort((a, b) => a.price - b.price);
  const unlocked = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  return (
    <div className="flex flex-col gap-8">
      <Wallet />
      <section>
        <div className="mb-3 flex items-end justify-between px-1">
          <div>
            <h2 className="text-xl font-medium">Sklep nagród</h2>
            <p className="text-sm text-mute">Masz <span className="text-ink num">{fmtInt(state.coins)}</span> monet do wydania</p>
          </div>
          <Button className="!h-10" onClick={() => open('shop')}><Plus size={14} /> Nagroda</Button>
        </div>
        {items.length === 0 ? (
          <Card className="p-6"><Empty icon={<ShoppingBag size={18} />} title="Pusty sklep" sub="Dodaj rzeczy, na które chcesz zbierać monety z zadań" /></Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it, i) => {
              const can = state.coins >= it.price;
              const pct = Math.min(100, (state.coins / it.price) * 100);
              return (
                <Card key={it.id} delay={0.03 * i} className="flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between">
                    <span className="grid size-10 place-items-center rounded-[10px] bg-raised text-sub"><ShoppingBag size={18} /></span>
                    <button onClick={() => open('shop', it)} aria-label="Edytuj" className="grid size-8 place-items-center rounded-full text-ink/40 hover:bg-white hover:text-ink"><PencilSimple size={14} /></button>
                  </div>
                  <div className="min-h-[44px]">
                    <p className="text-[1.05rem] font-medium tracking-tight">{it.name}</p>
                    {it.description && <p className="text-xs text-mute">{it.description}</p>}
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                    <motion.div className={`h-full rounded-full ${can ? 'bg-sun' : 'bg-ink'}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={spring} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm num">{fmtInt(it.price)} mon.{it.ownedCount ? <span className="text-xs text-mute"> · {it.ownedCount}×</span> : null}</span>
                    <button onClick={(e) => buyItem(state, mutate, pushToast, it, e.currentTarget)}
                      className={`h-9 rounded-[10px] px-4 text-[13px] transition-[background-color,transform] duration-150 active:scale-[0.97] ${can ? 'bg-ink text-white hover:bg-ink-2' : 'bg-raised text-mute'}`}>Kup</button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between px-1">
          <h2 className="text-xl font-medium">Osiągnięcia</h2>
          <span className="text-sm text-mute num">{unlocked}/{ACHIEVEMENTS.length}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ACHIEVEMENTS.map((a, i) => {
            const on = !!state.achievements[a.id];
            return (
              <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.02 * i }}
                className={`flex flex-col gap-2 rounded-xl p-4 ${on ? 'glass' : 'border border-dashed border-ink/15'}`}>
                <span className={`grid size-9 place-items-center rounded-full ${on ? 'bg-sun' : 'bg-ink/[0.05] text-ink/35'}`}>{on ? <Trophy size={16} /> : <Lock size={14} />}</span>
                <p className={`text-sm font-medium ${on ? '' : 'text-ink/45'}`}>{a.name}</p>
                <p className="text-[11px] text-mute">{a.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
