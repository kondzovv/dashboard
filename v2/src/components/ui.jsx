import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkle, Check, Warning } from '@phosphor-icons/react';

export const spring = { type: 'spring', stiffness: 260, damping: 26 };

export function Card({ className = '', children, delay = 0, ...rest }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay }}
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
      <div className="flex items-center gap-1.5">{children}</div>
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
      className={`grid size-9 shrink-0 place-items-center rounded-full transition active:scale-95 ${
        dark ? 'bg-ink text-white hover:bg-ink-2' : 'bg-white/85 text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] hover:bg-white'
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
    ghost: 'bg-white/70 text-ink hover:bg-white border border-line',
    danger: 'bg-rose/10 text-rose hover:bg-rose/15',
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition active:scale-[0.98] disabled:opacity-50 ${v} ${className}`}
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
      <span className="text-[13px] font-medium text-ink/70">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-mute">{hint}</span>}
      {error && <span className="text-xs text-rose">{error}</span>}
    </Tag>
  );
}

export const inputCls =
  'h-11 w-full rounded-2xl border border-line bg-white/80 px-4 text-[15px] outline-none transition placeholder:text-soft focus:border-ink/30 focus:bg-white';

export function Chips({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {options.map((o) => {
        const val = typeof o === 'string' ? o : o.value;
        const lab = typeof o === 'string' ? o : o.label;
        const active = val === value;
        return (
          <button
            key={val}
            type="button"
            onClick={() => onChange(val)}
            className={`h-8 rounded-full px-3.5 text-[13px] transition active:scale-95 ${
              active ? 'bg-ink text-white' : 'bg-white/70 text-ink/75 hover:bg-white'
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
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/25 backdrop-blur-[3px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-label={title}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={spring}
            className="flex max-h-[92dvh] w-full max-w-[460px] flex-col rounded-t-[2rem] bg-[#fbfaf6] shadow-[var(--shadow-pop)] sm:rounded-[2rem]"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-2">
              <h3 className="text-lg font-medium tracking-tight">{title}</h3>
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
      {icon && <div className="grid size-11 place-items-center rounded-full bg-white/80 text-ink/60">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {sub && <p className="max-w-[26ch] text-xs leading-relaxed text-mute">{sub}</p>}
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
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={spring}
            className={`pointer-events-auto relative flex min-w-[240px] max-w-sm items-center gap-3 overflow-hidden rounded-full py-2 pr-5 pl-2 shadow-[var(--shadow-pop)] ${
              t.tone === 'gold' ? 'bg-sun text-ink' : t.tone === 'error' ? 'bg-rose text-white' : 'bg-ink text-white'
            }`}
          >
            {t.tone === 'gold' && (
              <motion.span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.7),transparent)]"
                initial={{ left: '-40%' }} animate={{ left: '140%' }} transition={{ duration: 1.1, delay: 0.25, ease: [0.45, 0, 0.2, 1] }} />
            )}
            <motion.span
              initial={t.tone === 'gold' ? { rotate: -180, scale: 0.3 } : false} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14, delay: 0.08 }}
              className={`relative grid size-8 shrink-0 place-items-center rounded-full ${t.tone === 'gold' ? 'bg-ink text-sun' : 'bg-white/15'}`}>
              {t.tone === 'gold' ? <Sparkle size={15} weight="fill" /> : t.tone === 'error' ? <Warning size={15} /> : <Check size={15} weight="bold" />}
            </motion.span>
            <div className="relative min-w-0">
              <p className="truncate text-sm font-medium">{t.title}</p>
              {t.sub && <p className="truncate text-xs opacity-70">{t.sub}</p>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-shimmer rounded-[var(--radius-card)] bg-[linear-gradient(90deg,rgb(255_255_255/0.4),rgb(255_255_255/0.85),rgb(255_255_255/0.4))] bg-[length:200%_100%] ${className}`} />;
}
