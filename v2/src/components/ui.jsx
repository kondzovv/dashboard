import { useEffect } from 'react';
import { motion, AnimatePresence, useSpring } from 'motion/react';
import { introDelay } from '../lib/intro';
import { X, Check, Warning } from '@phosphor-icons/react';

// One easing curve for the whole interface (the celebrations have their own).
export const spring = { type: 'tween', ease: [0.22, 1, 0.36, 1], duration: 0.4 };

export function Card({ className = '', children, delay = 0, ...rest }) {
  const rx = useSpring(0, { stiffness: 220, damping: 22 });
  const ry = useSpring(0, { stiffness: 220, damping: 22 });
  const intro = introDelay();
  const tilt = (e) => {
    if (e.pointerType !== 'mouse' || document.documentElement.dataset.theme !== 'glass') return;
    const r = e.currentTarget.getBoundingClientRect();
    const amp = Math.min(3, 900 / r.width);
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 2 * amp);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 2 * amp);
  };
  return (
    <motion.section
      initial={intro ? { opacity: 0, y: 36, scale: 0.96 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={intro ? { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: intro + delay * 1.6 } : { ...spring, delay: Math.min(delay, 0.2) }}
      onPointerMove={tilt} onPointerLeave={() => { rx.set(0); ry.set(0); }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1400 }}
      className={`glass rounded-[var(--radius-card)] ${className}`}
      {...rest}
    >
      {children}
    </motion.section>
  );
}

export function CardHead({ title, children, className = '' }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <h2 className="text-[1.05rem] font-medium tracking-tight">{title}</h2>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}

export function IconBtn({ children, onClick, label, dark = false, className = '' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid size-9 shrink-0 place-items-center rounded-[10px] transition-[background-color,transform] duration-150 active:scale-[0.97] ${
        dark ? 'bg-ink text-white hover:bg-ink-2' : 'border border-line bg-card text-sub hover:bg-raised hover:text-ink'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Button({ children, variant = 'dark', className = '', ...rest }) {
  const v = {
    dark: 'bg-ink text-white hover:bg-ink-2',
    sun: 'bg-sun text-ink hover:bg-sun-deep',
    ghost: 'bg-card text-ink hover:bg-raised border border-line',
    danger: 'bg-rose/8 text-rose hover:bg-rose/12',
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-sm font-medium transition-[background-color,transform] duration-150 active:scale-[0.98] disabled:opacity-50 ${v} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Labels a single input. For a group of buttons (chips) pass `group` — a <label>
 *  around buttons would forward every click on the caption to the first button. */
export function Field({ label, hint, error, children, group = false }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="flex flex-col gap-2" {...(group ? { role: 'group', 'aria-label': label } : {})}>
      <span className="text-[13px] font-medium text-sub">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-mute">{hint}</span>}
      {error && <span className="text-xs text-rose">{error}</span>}
    </Tag>
  );
}

export const inputCls =
  'h-11 w-full rounded-[10px] border border-line bg-raised/60 px-4 text-[15px] outline-none transition-[background-color,border-color] duration-150 placeholder:text-soft focus:border-ink/30 focus:bg-card';

export function Chips({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map((o) => {
        const val = typeof o === 'string' ? o : o.value;
        const lab = typeof o === 'string' ? o : o.label;
        const active = val === value;
        return (
          <button
            key={val}
            type="button"
            onClick={() => onChange(val)}
            className={`h-8 rounded-lg px-3 text-[13px] transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
              active ? 'bg-ink text-white' : 'border border-line bg-card text-sub hover:bg-raised hover:text-ink'
            }`}
          >
            {lab}
          </button>
        );
      })}
    </div>
  );
}

/** Centered dialog on desktop, bottom sheet on phones. */
export function Modal({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/30 sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-label={title}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0, transition: { duration: 0.2 } }}
            transition={spring}
            className="lg flex max-h-[92dvh] w-full max-w-[460px] flex-col rounded-t-[20px] bg-card pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-pop)] sm:rounded-[20px] sm:pb-0"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-2">
              <h3 className="text-lg font-medium">{title}</h3>
              <IconBtn label="Zamknij" onClick={onClose}><X size={16} /></IconBtn>
            </div>
            <div className="thin-scroll flex flex-col gap-4 overflow-y-auto px-6 py-3">{children}</div>
            {footer && <div className="flex gap-2 px-6 pt-3 pb-6 [&>*]:flex-1">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Empty({ icon, title, sub, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center">
      {icon && <div className="grid size-10 place-items-center rounded-[10px] bg-raised text-mute">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {sub && <p className="max-w-[28ch] text-[13px] leading-5 text-mute">{sub}</p>}
      {action}
    </div>
  );
}

export function Toasts({ toasts }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-50 flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
            transition={spring}
            className={`pointer-events-auto relative flex min-w-[240px] max-w-sm items-center gap-3 overflow-hidden rounded-xl py-2 pr-4 pl-2 shadow-[var(--shadow-pop)] ${
              t.tone === 'error' ? 'bg-rose text-white' : 'bg-ink text-white'
            }`}
          >
            {t.tone === 'gold' && (
              <motion.span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(243_207_82/0.22),transparent)]"
                initial={{ left: '-40%' }} animate={{ left: '140%' }} transition={{ duration: 1.1, delay: 0.25, ease: [0.45, 0, 0.2, 1] }} />
            )}
            <motion.span
              initial={t.tone === 'gold' ? { rotate: -180, scale: 0.3 } : false} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14, delay: 0.08 }}
              className={`relative grid size-8 shrink-0 place-items-center rounded-lg ${t.tone === 'gold' ? 'bg-sun text-ink' : 'bg-white/10'}`}>
              {t.tone === 'gold' ? <Horizon size={18} /> : t.tone === 'error' ? <Warning size={16} /> : <Check size={16} weight="bold" />}
            </motion.span>
            <div className="relative min-w-0">
              <p className="truncate text-sm font-medium">{t.title}</p>
              {t.sub && <p className="truncate text-xs text-white/60">{t.sub}</p>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-shimmer rounded-[var(--radius-card)] bg-[linear-gradient(90deg,rgb(239_233_223/0.6),rgb(239_233_223/1),rgb(239_233_223/0.6))] bg-[length:200%_100%] ${className}`} />;
}

/** The signature: a half sun resting on a horizon line. Marks "today" and "done". */
export function Horizon({ size = 14, className = '', sun = 'var(--color-sun-deep)', line = 'currentColor' }) {
  return (
    <svg width={size} height={size * 0.62} viewBox="0 0 26 16" aria-hidden="true" className={`inline-block shrink-0 ${className}`}>
      <path d="M5 11a8 8 0 0 1 16 0Z" fill={sun} />
      <rect x="1" y="12.5" width="24" height="2.2" rx="1.1" fill={line} />
    </svg>
  );
}
