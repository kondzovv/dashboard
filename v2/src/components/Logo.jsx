// Pulpit symbol — "Horyzont": the day's sun over the desk, split by the horizon.
// Geometry from v2/design/logo/kit/pulpit-symbol.svg (256 grid). Don't redraw by hand.
export function LogoMark({ size = 22, className = '', reversed = false }) {
  return (
    <svg viewBox="40 36 176 176" width={size} height={size} className={className} aria-hidden="true">
      <path fill={reversed ? 'var(--color-sun)' : 'var(--color-sun-deep)'} d="M42.54 145A88 88 0 1 1 213.46 145Z" />
      <path fill={reversed ? 'var(--color-canvas)' : 'var(--color-ink)'} d="M47.26 159H208.74A88 88 0 0 1 47.26 159Z" />
    </svg>
  );
}

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={20} />
      <span className="tracking-tight">Pulpit</span>
    </span>
  );
}
