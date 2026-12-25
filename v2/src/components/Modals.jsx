import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Camera, Trash, Plus, Desktop, DownloadSimple } from '@phosphor-icons/react';
import { widgetSupported, widgetFolder, onWidgetChange, enableWidget, disableWidget, regrantWidget, downloadSkin, downloadText } from '../lib/widget';
import { useStore, logout } from '../lib/store';
import { timer, useTimer } from '../lib/timer';
import { sfx } from '../lib/sfx';
import { Modal, Button, Field, Chips, inputCls } from './ui';
import { scriptableScript } from '../lib/iosWidget';
import { BOX_SKIES } from './wow3';
import { fx } from './celebrate';
import {
  uid, ymd, TASK_TYPES, allSources, addEarning, fmtMoney, sumMonth, MONTHS_GEN, awardCoins, focusReward, REPEATS,
} from '../lib/logic';
import { MONEY_RANGES, METRICS, autoChartTitle } from '../lib/money';

const Ctx = createContext(null);
export const useModals = () => useContext(Ctx);

export const CATEGORY_COLORS = ['#1e1e1c', '#e2b72c', '#6fbf8e', '#e2735f', '#6c8fd6', '#b07cc6', '#d9925b', '#8b887f'];

export function ModalsProvider({ children }) {
  const [m, setM] = useState(null); // {kind, payload}
  const open = useCallback((kind, payload = null) => setM({ kind, payload }), []);
  const close = useCallback(() => setM(null), []);
  const p = { payload: m?.payload, close };
  return (
    <Ctx.Provider value={{ open, close }}>
      {children}
      <TaskModal open={m?.kind === 'task'} {...p} />
      <EarningModal open={m?.kind === 'earning'} {...p} />
      <ChartModal open={m?.kind === 'chart'} {...p} />
      <EventModal open={m?.kind === 'event'} {...p} />
      <HabitModal open={m?.kind === 'habit'} {...p} />
      <GoalModal open={m?.kind === 'goal'} {...p} />
      <FocusModal open={m?.kind === 'focus'} {...p} />
      <ShopModal open={m?.kind === 'shop'} {...p} />
      <ProfileModal open={m?.kind === 'profile'} {...p} />
      <SettingsModal open={m?.kind === 'settings'} {...p} />
      <TimerWatcher />
    </Ctx.Provider>
  );
}

/** Reset form state every time a modal opens. */
function useForm(open, init) {
  const [f, setF] = useState(init);
  const initRef = useRef(init); initRef.current = init;
  useEffect(() => { if (open) setF(initRef.current()); }, [open]);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  return [f, set, setF];
}

// ---------------------------------------------------------------------------
function TaskModal({ open, payload, close }) {
  const { state, mutate } = useStore();
  const edit = payload?.id ? payload : null;
  const [f, set, setF] = useForm(open, () => ({
    title: edit?.title || '', categoryId: edit?.categoryId || state.categories[0]?.id || '',
    reward: edit?.coinReward ?? 20, type: edit?.type || 'oneoff', dueDate: edit?.dueDate || payload?.dueDate || '', dueTime: edit?.dueTime || '', newCat: '', newColor: CATEGORY_COLORS[1], addingCat: false, err: '',
  }));
  const save = () => {
    if (!f.title.trim()) return setF({ ...f, err: 'Wpisz nazwę zadania' });
    mutate((s) => {
      let catId = f.categoryId;
      if (f.addingCat && f.newCat.trim()) {
        catId = uid(); s.categories.push({ id: catId, name: f.newCat.trim(), color: f.newColor, emoji: '' });
      }
      const due = { dueDate: f.dueDate || null, dueTime: f.dueDate && f.dueTime ? f.dueTime : null };
      if (edit) Object.assign(s.tasks.find((t) => t.id === edit.id), { title: f.title.trim(), categoryId: catId, coinReward: +f.reward || 0, type: f.type, ...due });
      else s.tasks.push({ id: uid(), title: f.title.trim(), categoryId: catId, coinReward: +f.reward || 0, type: f.type, ...due, createdAt: new Date().toISOString(), completed: false, lastCompletedAt: null });
    });
    sfx.tick(state); close();
  };
  const del = () => { mutate((s) => { s.tasks = s.tasks.filter((t) => t.id !== edit.id); }); close(); };
  return (
    <Modal open={open} onClose={close} title={edit ? 'Edytuj zadanie' : 'Nowe zadanie'}
      footer={<>{edit && <Button variant="danger" onClick={del}><Trash size={16} /> Usuń</Button>}<Button onClick={save}>{edit ? 'Zapisz' : 'Dodaj'}</Button></>}>
      <Field label="Nazwa" error={f.err}>
        <input autoFocus className={inputCls} value={f.title} onChange={set('title')} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="np. Trening nóg" />
      </Field>
      <Field group label="Kategoria">
        <div className="flex flex-wrap gap-1.5">
          {state.categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setF({ ...f, categoryId: c.id, addingCat: false })}
              className={`flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] transition-colors duration-150 ${f.categoryId === c.id && !f.addingCat ? 'bg-ink text-white' : 'border border-line bg-card hover:bg-raised'}`}>
              <span className="size-2 rounded-full" style={{ background: c.color }} />{c.name}
            </button>
          ))}
          <button type="button" onClick={() => setF({ ...f, addingCat: !f.addingCat })}
            className={`flex h-8 items-center gap-1 rounded-lg px-3 text-[13px] ${f.addingCat ? 'bg-sun' : 'border border-dashed border-ink/25 hover:bg-raised'}`}>
            <Plus size={12} /> Nowa
          </button>
        </div>
        {f.addingCat && (
          <div className="flex flex-col gap-2 rounded-2xl bg-white/60 p-3">
            <input className={inputCls} placeholder="Nazwa kategorii" value={f.newCat} onChange={set('newCat')} />
            <div className="flex gap-2">
              {CATEGORY_COLORS.map((c) => (
                <button key={c} type="button" aria-label={c} onClick={() => setF({ ...f, newColor: c })}
                  className={`size-6 rounded-full transition ${f.newColor === c ? 'ring-2 ring-ink ring-offset-2 ring-offset-white' : ''}`} style={{ background: c }} />
              ))}
            </div>
          </div>
        )}
      </Field>
      <Field group label="Nagroda (monety)">
        <div className="flex items-center gap-2">
          <Chips options={['5', '10', '20', '30', '50', '100']} value={String(f.reward)} onChange={(v) => setF({ ...f, reward: +v })} />
          <input aria-label="Własna nagroda" className={`${inputCls} !h-8 !w-20 !rounded-lg !px-3 text-[13px]`} inputMode="numeric" value={f.reward} onChange={(e) => setF({ ...f, reward: e.target.value.replace(/\D/g, '') })} />
        </div>
      </Field>
      <Field group label="Powtarzanie">
        <Chips options={Object.entries(TASK_TYPES).map(([value, label]) => ({ value, label }))} value={f.type} onChange={set('type')} />
      </Field>
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <Field label="Termin" hint="Opcjonalnie — zadanie pojawi się w kalendarzu">
          <input type="date" className={inputCls} value={f.dueDate} onChange={set('dueDate')} />
        </Field>
        <Field label="Godzina">
          <input type="time" step="900" disabled={!f.dueDate} className={`${inputCls} w-32 disabled:opacity-40`} value={f.dueTime} onChange={set('dueTime')} />
        </Field>
      </div>
      {f.dueDate && <button type="button" className="-mt-2 self-start text-xs text-mute underline" onClick={() => setF({ ...f, dueDate: '', dueTime: '' })}>Usuń termin</button>}
    </Modal>
  );
}

// ---------------------------------------------------------------------------
function EarningModal({ open, payload, close }) {
  const { state, mutate, pushToast } = useStore();
  const edit = payload?.id ? payload : null;
  const [f, set, setF] = useForm(open, () => edit
    ? { amount: String(edit.amount), note: edit.note || '', source: edit.source || 'Inne', date: edit.date, newSrc: '', adding: false, err: '' }
    : { amount: '', note: '', source: 'Praca', date: ymd(), newSrc: '', adding: false, err: '' });
  const save = () => {
    const amount = parseFloat(String(f.amount).replace(',', '.'));
    if (!(amount > 0)) return setF({ ...f, err: 'Podaj kwotę większą od zera' });
    let goalHit = false;
    mutate((s) => {
      let src = f.source;
      if (f.adding && f.newSrc.trim()) {
        src = f.newSrc.trim();
        if (!allSources(s).includes(src)) s.moneySources.push({ name: src, emoji: '' });
      }
      if (edit) {
        const e = s.earnings.find((x) => x.id === edit.id);
        if (e) Object.assign(e, { amount, note: f.note.trim(), source: src, date: f.date });
      } else goalHit = addEarning(s, { amount, note: f.note.trim(), source: src, date: f.date }).goalHit;
    });
    if (edit) pushToast('Zapisano zmiany', `${fmtMoney(amount)} · ${f.note || f.source}`);
    else {
      sfx.cash(state); fx.cash(amount);
      if (goalHit) setTimeout(() => { sfx.done(state); fx.sunrise({ kind: 'goal', title: 'Cel miesiąca', sub: `${fmtMoney(state.moneyGoal)} zarobione w tym miesiącu`, stat: '100%' }); }, 1300);
      else {
        // Crossing 25/50/75% of the goal gets a small nod.
        const before = sumMonth(state), goal = state.moneyGoal || 0;
        const q = goal ? [0.25, 0.5, 0.75].find((p) => before < goal * p && before + amount >= goal * p && f.date.slice(0, 7) === ymd().slice(0, 7)) : null;
        if (q) setTimeout(() => { fx.confetti(0.45); pushToast(`${q * 100}% celu miesiąca`, `Zostało ${fmtMoney(goal - before - amount)}`, 'gold'); }, 1100);
      }
    }
    close();
  };
  const remove = () => { mutate((s) => { s.earnings = s.earnings.filter((x) => x.id !== edit.id); }); pushToast('Usunięto wpis', fmtMoney(edit.amount)); close(); };
  return (
    <Modal open={open} onClose={close} title={edit ? 'Edytuj zarobek' : 'Dodaj zarobek'}
      footer={<>{edit && <Button variant="danger" onClick={remove} className="mr-auto"><Trash size={14} /> Usuń</Button>}<Button onClick={save}>{edit ? 'Zapisz' : 'Dodaj'}</Button></>}>
      <Field label="Kwota (zł)" error={f.err}>
        <input autoFocus={!edit} className={`${inputCls} !h-14 text-2xl font-normal num`} inputMode="decimal" placeholder="0" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/[^\d.,]/g, '') })} />
      </Field>
      <Field label="Za co" hint="Opcjonalnie">
        <input className={inputCls} placeholder="np. Projekt logo" value={f.note} onChange={set('note')} />
      </Field>
      <Field group label="Źródło">
        <div className="flex flex-wrap gap-1.5">
          <Chips options={allSources(state)} value={f.adding ? null : f.source} onChange={(v) => setF({ ...f, source: v, adding: false })} />
          <button type="button" onClick={() => setF({ ...f, adding: !f.adding })}
            className={`flex h-8 items-center gap-1 rounded-lg px-3 text-[13px] ${f.adding ? 'bg-sun' : 'border border-dashed border-ink/25 hover:bg-raised'}`}>
            <Plus size={12} /> Nowe
          </button>
        </div>
        {f.adding && <input className={inputCls} placeholder="Nazwa nowego źródła" value={f.newSrc} onChange={set('newSrc')} />}
      </Field>
      <Field label="Data">
        <input type="date" className={inputCls} value={f.date} onChange={set('date')} />
      </Field>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
function ChartModal({ open, close }) {
  const { state, mutate } = useStore();
  const [f, set, setF] = useForm(open, () => ({ range: 'thisMonth', metric: 'sum', source: '', title: '' }));
  const srcs = allSources(state);
  const save = () => {
    mutate((s) => { s.moneyCharts.push({ id: uid(), range: f.range, metric: f.metric, source: f.metric === 'source' ? '' : f.source, title: f.title.trim() }); });
    close();
  };
  return (
    <Modal open={open} onClose={close} title="Nowy wykres" footer={<Button onClick={save}>Dodaj wykres</Button>}>
      <Field group label="Zakres">
        <Chips options={MONEY_RANGES.map((r) => ({ value: r.id, label: r.label }))} value={f.range} onChange={(v) => setF({ ...f, range: v })} />
      </Field>
      <Field group label="Co pokazać">
        <Chips options={METRICS} value={f.metric} onChange={(v) => setF({ ...f, metric: v })} />
      </Field>
      {f.metric !== 'source' && (
        <Field group label="Źródło" hint="Opcjonalnie — tylko jedno źródło">
          <Chips options={[{ value: '', label: 'Wszystkie' }, ...srcs]} value={f.source} onChange={(v) => setF({ ...f, source: v })} />
        </Field>
      )}
      <Field label="Nazwa" hint="Opcjonalnie">
        <input className={inputCls} placeholder={autoChartTitle(f)} value={f.title} onChange={set('title')} />
      </Field>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
function EventModal({ open, payload, close }) {
  const { mutate } = useStore();
  const edit = payload?.id ? payload : null;
  const occ = payload?.occDate; // the clicked day of a repeating series
  const [f, set, setF] = useForm(open, () => {
    const start = edit?.start || payload?.start || `${String(Math.min(22, new Date().getHours() + 1)).padStart(2, '0')}:00`;
    const [h, mi] = start.split(':').map(Number);
    return { title: edit?.title || '', note: edit?.note || '', date: edit?.date || payload?.date || ymd(), start, end: edit?.end || `${String(Math.min(23, h + 1)).padStart(2, '0')}:${String(mi).padStart(2, '0')}`, repeat: edit?.repeat || 'none', err: '', askDel: false };
  });
  const repeating = edit && edit.repeat && edit.repeat !== 'none';
  const save = () => {
    if (!f.title.trim()) return setF({ ...f, err: 'Wpisz nazwę' });
    if (f.end <= f.start) return setF({ ...f, err: 'Koniec musi być po początku' });
    const ev = { title: f.title.trim(), note: f.note.trim(), date: f.date, start: f.start, end: f.end, repeat: f.repeat };
    mutate((s) => {
      if (edit) Object.assign(s.events.find((e) => e.id === edit.id), ev);
      else s.events.push({ id: uid(), skip: [], ...ev });
    });
    close();
  };
  const delAll = () => { mutate((s) => { s.events = s.events.filter((e) => e.id !== edit.id); }); close(); };
  const delOne = () => {
    mutate((s) => { const e = s.events.find((x) => x.id === edit.id); e.skip = [...new Set([...(e.skip || []), occ])]; });
    close();
  };
  const occLabel = occ ? `${+occ.slice(8)} ${MONTHS_GEN[+occ.slice(5, 7) - 1]}` : '';
  const footer = f.askDel ? (
    <div className="flex !flex-none w-full flex-col gap-2">
      <p className="text-center text-xs text-mute">To wydarzenie się powtarza. Co usunąć?</p>
      <div className="flex gap-2 [&>*]:flex-1">
        <Button variant="ghost" onClick={delOne}>Tylko {occLabel}</Button>
        <Button variant="danger" onClick={delAll}>Całą serię</Button>
      </div>
      <button className="text-xs text-mute underline" onClick={() => setF({ ...f, askDel: false })}>Anuluj</button>
    </div>
  ) : (
    <>{edit && <Button variant="danger" onClick={repeating && occ ? () => setF({ ...f, askDel: true }) : delAll}><Trash size={16} /> Usuń</Button>}<Button onClick={save}>{edit ? 'Zapisz' : 'Dodaj'}</Button></>
  );
  return (
    <Modal open={open} onClose={close} title={edit ? 'Wydarzenie' : 'Nowe wydarzenie'} footer={footer}>
      <Field label="Nazwa" error={f.err}><input autoFocus={!edit} className={inputCls} value={f.title} onChange={set('title')} placeholder="np. Siłownia" /></Field>
      <Field label="Opis" hint="Opcjonalnie"><input className={inputCls} value={f.note} onChange={set('note')} /></Field>
      <Field group label="Powtarzanie">
        <Chips options={REPEATS} value={f.repeat} onChange={(v) => setF({ ...f, repeat: v })} />
      </Field>
      <Field label={f.repeat === 'none' ? 'Dzień' : 'Od dnia'} hint={repeating ? 'Zmiany dotyczą całej serii' : undefined}>
        <input type="date" className={inputCls} value={f.date} onChange={set('date')} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Od"><input type="time" step="900" className={inputCls} value={f.start} onChange={set('start')} /></Field>
        <Field label="Do"><input type="time" step="900" className={inputCls} value={f.end} onChange={set('end')} /></Field>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
function HabitModal({ open, payload, close }) {
  const { mutate } = useStore();
  const edit = payload?.id ? payload : null;
  const [f, set, setF] = useForm(open, () => ({ name: edit?.name || '', err: '' }));
  const save = () => {
    if (!f.name.trim()) return setF({ ...f, err: 'Wpisz nazwę nawyku' });
    mutate((s) => {
      if (edit) s.habits.find((h) => h.id === edit.id).name = f.name.trim();
      else s.habits.push({ id: uid(), name: f.name.trim(), log: {}, createdAt: new Date().toISOString() });
    });
    close();
  };
  const del = () => { mutate((s) => { s.habits = s.habits.filter((h) => h.id !== edit.id); }); close(); };
  return (
    <Modal open={open} onClose={close} title={edit ? 'Edytuj nawyk' : 'Nowy nawyk'}
      footer={<>{edit && <Button variant="danger" onClick={del}><Trash size={16} /> Usuń</Button>}<Button onClick={save}>{edit ? 'Zapisz' : 'Dodaj'}</Button></>}>
      <Field label="Nawyk" hint="Coś, co chcesz odhaczać codziennie" error={f.err}>
        <input autoFocus className={inputCls} value={f.name} onChange={set('name')} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder="np. 2 litry wody" />
      </Field>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
function GoalModal({ open, close }) {
  const { state, mutate } = useStore();
  const [f, , setF] = useForm(open, () => ({ v: state.moneyGoal ? String(state.moneyGoal) : '' }));
  const now = new Date();
  const save = (val) => { mutate((s) => { s.moneyGoal = Math.max(0, Math.round(val)); }); close(); };
  return (
    <Modal open={open} onClose={close} title="Cel miesięczny"
      footer={<>{state.moneyGoal > 0 && <Button variant="ghost" onClick={() => save(0)}>Usuń cel</Button>}<Button onClick={() => save(+f.v || 0)}>Zapisz</Button></>}>
      <p className="text-sm text-mute">Ile chcesz zarobić do końca {MONTHS_GEN[now.getMonth()]}? Teraz masz {fmtMoney(sumMonth(state))}.</p>
      <Field label="Kwota (zł)">
        <input autoFocus className={`${inputCls} !h-14 text-2xl font-normal num`} inputMode="numeric" value={f.v} onChange={(e) => setF({ v: e.target.value.replace(/\D/g, '') })} />
      </Field>
      <Chips options={['500', '1000', '2000', '3000', '5000', '8000']} value={f.v} onChange={(v) => setF({ v })} />
    </Modal>
  );
}

// ---------------------------------------------------------------------------
function FocusModal({ open, close }) {
  const t = useTimer();
  const [f, , setF] = useForm(open, () => ({ v: String(timer.get().duration) }));
  const save = () => { const n = Math.min(240, Math.max(1, +f.v || 25)); timer.setDuration(n); close(); };
  return (
    <Modal open={open} onClose={close} title="Długość sesji focus" footer={<Button onClick={save}>Ustaw</Button>}>
      {t.running && <p className="rounded-[10px] bg-sun-soft px-4 py-3 text-sm">Zmiana długości zatrzyma trwającą sesję</p>}
      <Chips options={['15', '25', '45', '50', '60', '90']} value={f.v} onChange={(v) => setF({ v })} />
      <Field label="Własna (minuty)">
        <input className={inputCls} inputMode="numeric" value={f.v} onChange={(e) => setF({ v: e.target.value.replace(/\D/g, '') })} />
      </Field>
      <p className="text-xs text-mute">Za ukończoną sesję: <span className="text-ink">+{focusReward(+f.v || 0)} monet i XP</span> (1 za każde 5 min).</p>
    </Modal>
  );
}

/** Always mounted: logs a finished focus round even if you're on another page. */
function TimerWatcher() {
  const t = useTimer();
  const { state, mutate, pushToast } = useStore();
  const done = useRef(false);
  useEffect(() => {
    if (t.running && t.remaining === 0 && !done.current) {
      done.current = true;
      const minutes = t.duration;
      const coins = focusReward(minutes);
      const res = mutate((s) => {
        s.focusSessions.push({ id: uid(), date: ymd(), minutes, coins, endedAt: new Date().toISOString() });
        return coins > 0 ? awardCoins(s, coins) : null;
      });
      timer.reset();
      sfx.done(state);
      const ring = document.querySelector('[data-focus-ring]');
      if (coins > 0) { fx.burst(ring); fx.coins(ring, coins * 6); }
      fx.sunrise({ kind: 'focus', title: 'Sesja zamknięta', sub: `${minutes} min skupienia${coins ? ` · +${coins} monet i XP` : ''} — zrób przerwę`, stat: `${minutes}′` });
      if (res?.leveledUp) sfx.levelUp(state);
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Sesja focus zakończona', { body: `${minutes} min` });
    }
    if (!t.running) done.current = false;
  }, [t.running, t.remaining, t.duration, mutate, pushToast, state]);
  return null;
}

// ---------------------------------------------------------------------------
function ShopModal({ open, payload, close }) {
  const { mutate } = useStore();
  const edit = payload?.id ? payload : null;
  const [f, set, setF] = useForm(open, () => ({ name: edit?.name || '', description: edit?.description || '', price: edit ? String(edit.price) : '100', err: '' }));
  const save = () => {
    if (!f.name.trim()) return setF({ ...f, err: 'Wpisz nazwę nagrody' });
    const item = { name: f.name.trim(), description: f.description.trim(), price: Math.max(1, +f.price || 1) };
    mutate((s) => {
      if (edit) Object.assign(s.shopItems.find((i) => i.id === edit.id), item);
      else s.shopItems.push({ id: uid(), emoji: '', owned: false, ownedCount: 0, ...item });
    });
    close();
  };
  const del = () => { mutate((s) => { s.shopItems = s.shopItems.filter((i) => i.id !== edit.id); }); close(); };
  return (
    <Modal open={open} onClose={close} title={edit ? 'Edytuj nagrodę' : 'Nowa nagroda'}
      footer={<>{edit && <Button variant="danger" onClick={del}><Trash size={16} /> Usuń</Button>}<Button onClick={save}>{edit ? 'Zapisz' : 'Dodaj'}</Button></>}>
      <Field label="Nagroda" error={f.err}><input autoFocus className={inputCls} value={f.name} onChange={set('name')} placeholder="np. Odcinek serialu" /></Field>
      <Field label="Opis" hint="Opcjonalnie"><input className={inputCls} value={f.description} onChange={set('description')} /></Field>
      <Field group label="Cena (monety)">
        <div className="flex items-center gap-2">
          <Chips options={['50', '100', '250', '500', '1000']} value={f.price} onChange={set('price')} />
          <input aria-label="Własna cena" className={`${inputCls} !h-8 !w-20 !rounded-lg !px-3 text-[13px]`} inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/\D/g, '') })} />
        </div>
      </Field>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
async function shrinkImage(file, max = 520) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

function ProfileModal({ open, close }) {
  const { state, mutate, user } = useStore();
  const [f, set, setF] = useForm(open, () => ({ name: state.profile.name, role: state.profile.role, photo: state.profile.photo, err: '' }));
  const fileRef = useRef(null);
  const pick = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try { setF({ ...f, photo: await shrinkImage(file), err: '' }); } catch { setF({ ...f, err: 'Nie udało się wczytać zdjęcia' }); }
  };
  const save = () => { mutate((s) => { s.profile = { name: f.name.trim(), role: f.role.trim(), photo: f.photo }; }); close(); };
  return (
    <Modal open={open} onClose={close} title="Profil" footer={<Button onClick={save}>Zapisz</Button>}>
      <div className="flex items-center gap-4">
        <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-raised">
          {f.photo && <img src={f.photo} alt="" className="size-full object-cover" />}
        </div>
        <div className="flex flex-col gap-2">
          <Button variant="ghost" className="!h-9" onClick={() => fileRef.current?.click()}><Camera size={16} /> Wybierz zdjęcie</Button>
          {f.photo && <button className="text-left text-xs text-mute hover:text-rose" onClick={() => setF({ ...f, photo: '' })}>Usuń zdjęcie</button>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      </div>
      {f.err && <p className="text-xs text-rose">{f.err}</p>}
      <Field label="Imię" hint={`Puste = ${user.email.split('@')[0]}`}><input className={inputCls} value={f.name} onChange={set('name')} /></Field>
      <Field label="Podpis" hint="np. Student · Freelancer"><input className={inputCls} value={f.role} onChange={set('role')} /></Field>
    </Modal>
  );
}

function SettingsModal({ open, close }) {
  const { state, mutate, user, pushToast } = useStore();
  const toggle = (k) => mutate((s) => { s.settings[k] = !s.settings[k]; });
  const notif = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  const [theme, setThemeState] = useState(() => document.documentElement.dataset.theme || 'glass');
  const setTheme = (t) => { setThemeState(t); document.documentElement.dataset.theme = t; localStorage.setItem('pulpit-theme', t); };
  const exportJson = () => {
    downloadText(`pulpit-backup-${ymd()}.json`, JSON.stringify(state, null, 2), 'application/json');
    pushToast('Pobrano kopię', 'Plik JSON z wszystkimi danymi');
  };
  return (
    <Modal open={open} onClose={close} title="Ustawienia">
      <Field label="Wygląd" group>
        <Chips value={theme} onChange={setTheme} options={[{ value: 'glass', label: 'Szkło' }, { value: 'paper', label: 'Papier' }]} />
      </Field>
      {theme === 'glass' && (
        <Field label="Niebo" group>
          <Chips value={state.settings.sky || 'auto'} onChange={(v) => mutate((s) => { s.settings.sky = v === 'auto' ? null : v; })}
            options={[{ value: 'auto', label: 'Wg pory dnia' }, ...BOX_SKIES.map((k) => ({ value: k.id, label: k.name, disabled: !(state.skies || []).includes(k.id) }))].filter((o) => !o.disabled)} />
          {(state.skies || []).length < BOX_SKIES.length && <p className="mt-2 text-xs text-mute">Kolejne nieba wypadają z pudełek z nagrodami</p>}
        </Field>
      )}
      <Toggle label="Dźwięki" on={state.settings.sound !== false} onClick={() => toggle('sound')} />
      <Toggle label="Wibracje" on={state.settings.vibrate !== false} onClick={() => toggle('vibrate')} />
      {notif !== 'unsupported' && (
        <Toggle label="Powiadomienie po sesji focus" on={notif === 'granted'} onClick={() => notif === 'default' && Notification.requestPermission()} />
      )}
      <WidgetSection />
      <IosWidgetSection />
      <button type="button" onClick={exportJson} className="flex items-center gap-3 rounded-xl border border-line bg-raised/60 px-4 py-3 text-left text-sm transition-colors duration-150 hover:bg-raised">
        <DownloadSimple size={18} className="text-mute" />
        <span className="flex-1">Kopia zapasowa (JSON)<span className="block text-xs text-mute">Pobierz wszystkie dane do pliku</span></span>
      </button>
      <div className="flex flex-col gap-2 rounded-2xl bg-white/60 p-4 text-sm">
        <span className="text-mute">Zalogowano jako</span>
        <span className="truncate">{user.email}</span>
        <a href="../stara/" className="text-mute underline underline-offset-4 hover:text-ink">Archiwum starej wersji (tylko podgląd)</a>
      </div>
      <Button variant="ghost" onClick={logout} className="mb-4">Wyloguj</Button>
    </Modal>
  );
}

function IosWidgetSection() {
  const { pushToast } = useStore();
  const [help, setHelp] = useState(false);
  const copy = async () => {
    const txt = scriptableScript();
    try { await navigator.clipboard.writeText(txt); pushToast('Skopiowano skrypt', 'Wklej go w Scriptable jako nowy skrypt'); }
    catch { downloadText('Pulpit.js', txt, 'text/javascript'); pushToast('Pobrano Pulpit.js', 'Otwórz plik w Scriptable'); }
  };
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-raised/60 p-4 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span>Widżet na iPhone<span className="block text-xs text-mute">Ekran blokady i ekran początkowy, przez apkę Scriptable</span></span>
        <Button variant="ghost" className="!h-9 shrink-0" onClick={copy}>Kopiuj skrypt</Button>
      </div>
      <button type="button" onClick={() => setHelp(!help)} className="text-left text-xs text-sub underline underline-offset-4">{help ? 'Ukryj instrukcję' : 'Jak to ustawić'}</button>
      {help && (
        <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-xs text-sub">
          <li>Zainstaluj darmową apkę Scriptable z App Store.</li>
          <li>Stuknij „Kopiuj skrypt”, w Scriptable stuknij „+”, wklej i nazwij skrypt „Pulpit”.</li>
          <li>Uruchom go raz (▶) i zaloguj się tym samym e-mailem i hasłem co tutaj. Dane zostają w pęku kluczy iPhone’a.</li>
          <li>Ekran blokady: przytrzymaj go → Dostosuj → Ekran blokady → Dodaj widżety → Scriptable. Stuknij widżet i wybierz skrypt „Pulpit”.</li>
          <li>Ekran początkowy: przytrzymaj puste miejsce → „+” → Scriptable → mały, średni lub duży, potem wybierz skrypt „Pulpit”.</li>
          <li>Masz już starszą wersję? Otwórz skrypt „Pulpit” w Scriptable, zaznacz cały tekst i wklej w jego miejsce nowy. Logowanie zostaje.</li>
        </ol>
      )}
    </div>
  );
}

function WidgetSection() {
  const { state, pushToast } = useStore();
  const [folder, setFolder] = useState(widgetFolder);
  const [help, setHelp] = useState(false);
  useEffect(() => onWidgetChange(() => setFolder(widgetFolder())), []);
  const on = async () => {
    const r = await enableWidget(state);
    if (r.ok) { pushToast('Widget włączony', `Zapisuję dane w folderze ${r.folder}`, 'gold'); setHelp(true); }
    else if (r.reason === 'unsupported') pushToast('Niedostępne tutaj', 'Otwórz Pulpit w Edge lub Chrome na komputerze', 'error');
    else if (r.reason !== 'abort') pushToast('Nie udało się', 'Spróbuj innego folderu', 'error');
  };
  if (!widgetSupported()) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-white/60 px-4 py-3 text-sm">
        <Desktop size={18} className="text-ink/40" />
        <span className="flex-1 text-ink/60">Widget na pulpit (Windows)<span className="block text-xs text-mute">Dostępny w Edge/Chrome na komputerze</span></span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white/60 p-4 text-sm">
      <div className="flex items-center gap-3">
        <Desktop size={18} className="text-ink/60" />
        <span className="flex-1">Widget na pulpit (Windows)
          <span className="block text-xs text-mute">{folder ? `Włączony · folder ${folder}` : 'To-do i cel miesiąca na pulpicie (Rainmeter)'}</span>
        </span>
        {!folder && <Button className="!h-9 !px-4" onClick={on}>Włącz</Button>}
      </div>
      {folder && (
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" className="!h-9 !px-3.5 text-xs" onClick={() => downloadSkin('todo')}>Skin: To-Do</Button>
          <Button variant="ghost" className="!h-9 !px-3.5 text-xs" onClick={() => downloadSkin('goal')}>Skin: Cel</Button>
          <Button variant="ghost" className="!h-9 !px-3.5 text-xs" onClick={async () => pushToast((await regrantWidget()) ? 'Zapisano plik widgetu' : 'Brak dostępu do folderu', '')}>Zapisz teraz</Button>
          <Button variant="ghost" className="!h-9 !px-3.5 text-xs" onClick={() => setHelp(!help)}>{help ? 'Ukryj instrukcję' : 'Instrukcja'}</Button>
          <Button variant="danger" className="!h-9 !px-3.5 text-xs" onClick={disableWidget}>Wyłącz</Button>
        </div>
      )}
      {folder && help && (
        <ol className="ml-4 list-decimal space-y-1.5 text-xs leading-relaxed text-ink/70">
          <li>Plik <b>dashboard-widget.txt</b> zapisuje się sam w wybranym folderze. Najprościej użyć <b>C:\DashboardWidget</b>, wtedy skiny działają bez zmian.</li>
          <li>Zainstaluj Rainmeter (rainmeter.net).</li>
          <li>W <b>Dokumenty\Rainmeter\Skins</b> utwórz <b>dwa osobne foldery</b> (np. Kasa-Todo i Kasa-Cel) i wrzuć do każdego jeden skin.</li>
          <li>W Rainmeterze <b>Refresh all</b> i załaduj oba.</li>
          <li>Autostart: zainstaluj Pulpit w Edge jako apkę, potem <b>edge://apps</b> → prawy klik → „Uruchamiaj przy logowaniu”.</li>
          <li>Gdy plik przestanie się odświeżać po restarcie, kliknij „Zapisz teraz” (przeglądarka raz zapyta o zgodę).</li>
        </ol>
      )}
    </div>
  );
}

function Toggle({ label, on, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center justify-between rounded-2xl bg-white/60 px-4 py-3 text-left text-sm">
      {label}
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${on ? 'bg-ink' : 'bg-ink/15'}`}>
        <span className={`size-5 rounded-full bg-white shadow transition ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
