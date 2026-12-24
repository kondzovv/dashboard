// Focus timer that survives reloads: persisted in localStorage, shared by every
// component through useSyncExternalStore.
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'pulpit-focus';
const listeners = new Set();
let snap = read();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && typeof v.duration === 'number') return v;
  } catch { /* ignore */ }
  return { duration: 25, endsAt: null, left: 25 * 60 };
}
function write(next) {
  snap = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

export const timer = {
  get: () => snap,
  remaining() {
    return snap.endsAt ? Math.max(0, Math.round((snap.endsAt - Date.now()) / 1000)) : snap.left;
  },
  start() { if (!snap.endsAt) write({ ...snap, endsAt: Date.now() + snap.left * 1000 }); },
  pause() { if (snap.endsAt) write({ ...snap, endsAt: null, left: timer.remaining() }); },
  reset() { write({ ...snap, endsAt: null, left: snap.duration * 60 }); },
  setDuration(min) { write({ duration: min, endsAt: null, left: min * 60 }); },
  /** Minutes actually focused so far in the current round. */
  elapsedMin() { return Math.floor((snap.duration * 60 - timer.remaining()) / 60); },
};

export function useTimer() {
  const s = useSyncExternalStore(subscribe, timer.get);
  // While running, nudge subscribers once a second so the clock re-renders.
  useEffect(() => {
    if (!s.endsAt) return;
    const id = setInterval(() => listeners.forEach((l) => l()), 1000);
    return () => clearInterval(id);
  }, [s.endsAt]);
  useSyncExternalStore(subscribe, () => (s.endsAt ? timer.remaining() : s.left));
  return { ...s, running: !!s.endsAt, remaining: timer.remaining() };
}
