import { memo, useEffect, useRef, useState } from 'react';
import { animate, motion, AnimatePresence } from 'motion/react';
import { introDelay } from '../lib/intro';
import { fmtInt } from '../lib/logic';

/** Number that springs from its previous value; writes to the DOM directly (no re-renders). */
export const CountUp = memo(function CountUp({ value, format = fmtInt }) {
  const ref = useRef(null);
  const intro = useRef(introDelay());
  const prev = useRef(intro.current ? 0 : value);
  useEffect(() => {
    const from = prev.current; prev.current = value;
    if (!ref.current) return;
    if (from === value) { ref.current.textContent = format(value); return; }
    const delay = intro.current; intro.current = 0;
    const c = animate(from, value, { duration: delay ? 1.4 : 0.9, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); } });
    return () => c.stop();
  }, [value, format]);
  return <span ref={ref}>{format(prev.current === value ? value : prev.current)}</span>;
});

/** Fire a floating "+30" from a DOM element. */
export function popFrom(el, text) {
  const r = el?.getBoundingClientRect?.();
  window.dispatchEvent(new CustomEvent('coinpop', {
    detail: { id: Math.random().toString(36).slice(2), x: r ? r.left + r.width / 2 : innerWidth / 2, y: r ? r.top : innerHeight / 2, text },
  }));
}

export function CoinPops() {
  const [pops, setPops] = useState([]);
  useEffect(() => {
    const f = (e) => {
      setPops((p) => [...p, e.detail]);
      setTimeout(() => setPops((p) => p.filter((x) => x.id !== e.detail.id)), 1100);
    };
    window.addEventListener('coinpop', f);
    return () => window.removeEventListener('coinpop', f);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      <AnimatePresence>
        {pops.map((p) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 0, scale: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0], y: -70, scale: 1 }}
            transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: p.x, top: p.y }}
            className="absolute -translate-x-1/2 rounded-lg bg-sun px-2.5 py-1 num text-sm font-medium text-ink shadow-[var(--shadow-pop)]"
          >
            {p.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
