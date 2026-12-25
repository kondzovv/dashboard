// "Wow" layer: a sky that follows the clock, glass that catches the light,
// an opening sunrise and the coin card. Everything here is decoration on top
// of the app — it reads no data except time and the store values it is given.
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, animate } from 'motion/react';
import { Fire } from '@phosphor-icons/react';
import { CountUp } from './fx';
import { Horizon } from './ui';
import { fmtInt } from '../lib/logic';
import { sfx } from '../lib/sfx';
import { INTRO, INTRO_DURATION as INTRO_MS, startIntro } from '../lib/intro';

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isGlass = () => document.documentElement.dataset.theme === 'glass';

// ---------------------------------------------------------------------------
// Sky: dawn → day → dusk → night, re-evaluated every minute.
export function skyAt(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 9) return 'dawn';
  if (h >= 9 && h < 17) return 'day';
  if (h >= 17 && h < 20.5) return 'dusk';
  return 'night';
}
const THEME_COLOR = { dawn: '#f3efe9', day: '#e9f1fb', dusk: '#f4e4e6', night: '#0b1024', lavender: '#efe9fb', ocean: '#e6f3f6', mint: '#ecf7ef', peach: '#fbeee6' };

function useNow(ms = 60000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export function Sky() {
  const now = useNow();
  const [pref, setPref] = useState({ pick: null, closed: null });
  useEffect(() => {
    const f = (e) => setPref(e.detail);
    window.addEventListener('sky-pref', f);
    return () => window.removeEventListener('sky-pref', f);
  }, []);
  const auto = skyAt(now);
  const closedTonight = pref.closed === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}` && now.getHours() >= 15;
  const sky = new URLSearchParams(location.search).get('sky') || (closedTonight ? 'night' : auto !== 'night' && pref.pick ? pref.pick : auto);
  useEffect(() => {
    document.documentElement.dataset.sky = sky;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[sky]);
  }, [sky]);

  // The sun travels a low arc from 6:00 to 20:00; at night a moon hangs still.
  const h = now.getHours() + now.getMinutes() / 60;
  const t = Math.min(1, Math.max(0, (h - 6) / 14));
  const sun = { left: `${8 + t * 84}%`, top: `${62 - Math.sin(Math.PI * t) * 52}%` };
  const stars = useMemo(() => Array.from({ length: 90 }, () => ({
    x: Math.random() * 100, y: Math.random() * 70, s: Math.random() < 0.15 ? 2 : 1, d: Math.random() * 4,
  })), []);

  return (
    <div className="sky pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {sky === 'night' ? (
        <>
          <div className="absolute inset-0">
            {stars.map((s, i) => (
              <span key={i} className="sky-star absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
            ))}
          </div>
          <div className="sky-moon absolute" style={{ left: '58%', top: '13%' }} />
        </>
      ) : (
        <div className={`sky-sun absolute ${['dawn', 'day', 'dusk'].includes(sky) ? sky : 'day'}`} style={sun} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Live glass: the specular highlight and rim follow the cursor; on phones the
// whole set of panes follows the tilt of the device (after a tap grants it).
export function LiveGlass() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0, last = null;
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = last.target.closest?.('.glass, .lg');
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${((last.clientX - r.left) / r.width) * 100}%`);
        el.style.setProperty('--my', `${((last.clientY - r.top) / r.height) * 100}%`);
        el.style.setProperty('--rim', '1');
      });
    };
    const onOut = (e) => {
      const el = e.target.closest?.('.glass, .lg');
      if (el && !el.contains(e.relatedTarget)) el.style.setProperty('--rim', '0');
    };
    const onTilt = (e) => {
      if (e.gamma == null) return;
      const g = Math.max(-30, Math.min(30, e.gamma)), b = Math.max(0, Math.min(90, e.beta));
      root.style.setProperty('--mx', `${50 + g * 1.6}%`);
      root.style.setProperty('--my', `${(b - 45) * 1.2 + 10}%`);
      window.dispatchEvent(new CustomEvent('devtilt', { detail: { g, b } }));
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('deviceorientation', onTilt, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('deviceorientation', onTilt);
    };
  }, []);
  return null;
}

/** iOS asks for motion access once, and only from a tap. */
export function askMotion() {
  const D = window.DeviceOrientationEvent;
  if (D && typeof D.requestPermission === 'function' && !localStorage.getItem('pulpit-motion')) {
    D.requestPermission().then((r) => localStorage.setItem('pulpit-motion', r)).catch(() => {});
  }
}

/** Pointer + device tilt → spring rotation values for one element. */
export function useTilt(max = 10) {
  const rx = useSpring(0, { stiffness: 180, damping: 18 });
  const ry = useSpring(0, { stiffness: 180, damping: 18 });
  useEffect(() => {
    const f = (e) => { ry.set((e.detail.g / 30) * max); rx.set(((45 - e.detail.b) / 45) * max * 0.7); };
    window.addEventListener('devtilt', f);
    return () => window.removeEventListener('devtilt', f);
  }, [rx, ry, max]);
  const handlers = {
    onPointerMove: (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = e.currentTarget.getBoundingClientRect();
      ry.set(((e.clientX - r.left) / r.width - 0.5) * 2 * max);
      rx.set(-((e.clientY - r.top) / r.height - 0.5) * 2 * max);
    },
    onPointerLeave: () => { rx.set(0); ry.set(0); },
  };
  return { rx, ry, handlers };
}

// ---------------------------------------------------------------------------
// Opening scene: a line draws the horizon, the sun rises over it, then the
// whole scene lifts away and the cards float in underneath.
export function Intro({ name }) {
  const [on, setOn] = useState(INTRO);
  useEffect(() => {
    if (!INTRO) return;
    startIntro();
    sessionStorage.setItem('pulpit-intro', '1');
    const t = setTimeout(() => setOn(false), INTRO_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <AnimatePresence>
      {on && (
        <motion.div key="intro" className="intro fixed inset-0 z-[90] grid place-items-center" onClick={() => setOn(false)}
          exit={{ opacity: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }}>
          <motion.div className="flex flex-col items-center" exit={{ scale: 1.6, y: -40, opacity: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } }}>
            <div className="relative h-[84px] w-[220px]">
              <div className="absolute inset-x-0 top-0 h-[72px] overflow-hidden">
                <motion.div className="intro-sun absolute left-1/2 size-[132px] -translate-x-1/2 rounded-full"
                  initial={{ top: 140 }} animate={{ top: 6 }} transition={{ delay: 0.35, duration: 0.95, ease: [0.16, 1, 0.3, 1] }} />
              </div>
              <motion.div className="intro-line absolute inset-x-0 top-[76px] h-[5px] rounded-full"
                initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }} />
            </div>
            <motion.p className="intro-text mt-8 text-2xl font-light tracking-tight"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.5 }}>
              Pulpit{name ? ` · ${name}` : ''}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Card materials grow with the level.
export const TIERS = [
  { id: 'bronze', name: 'Brązowa', from: 1 },
  { id: 'silver', name: 'Srebrna', from: 5 },
  { id: 'gold', name: 'Złota', from: 10 },
  { id: 'platinum', name: 'Platynowa', from: 20 },
  { id: 'titanium', name: 'Tytanowa', from: 35 },
];
export const tierFor = (level) => [...TIERS].reverse().find((t) => level >= t.from) || TIERS[0];
export const nextTier = (level) => TIERS.find((t) => t.from > level);

// ---------------------------------------------------------------------------
// Coin card: a gold card with brushed metal, a holographic sheen that moves
// with the tilt, and stats on the back. Tap flips it.
export function CoinCard({ coins, streak, level, xp, name, stats, coinRef, state, skin }) {
  const [flip, setFlip] = useState(false);
  const tier = tierFor(level);
  const { rx, ry, handlers } = useTilt(12);
  const sx = useTransform(ry, [-12, 12], ['0%', '100%']);
  const sy = useTransform(rx, [12, -12], ['0%', '100%']);
  const holo = useTransform(ry, [-12, 12], [0, 140]);
  const flipV = useMotionValue(0);
  useEffect(() => { animate(flipV, flip ? 180 : 0, { type: 'spring', stiffness: 160, damping: 18 }); }, [flip, flipV]);
  const rotY = useTransform([ry, flipV], ([a, b]) => a + b);

  return (
    <div ref={coinRef} data-coin-target="" className="coin-card-wrap w-full sm:w-[340px]" style={{ perspective: 1000 }} {...handlers}>
      <motion.button type="button"
        onClick={() => { askMotion(); sfx.flip(state); setFlip((f) => !f); }}
        aria-label={`Karta monet: ${fmtInt(coins)} monet. Stuknij, żeby obrócić`}
        className="coin-card relative block aspect-[1.586] w-full text-left"
        style={{ rotateX: rx, rotateY: rotY, transformStyle: 'preserve-3d', '--sx': sx, '--sy': sy, '--holo': holo }}>
        {/* front */}
        <div className={`coin-face coin-front ${skin ? skin.cls : `tier-${tier.id}`} absolute inset-0 flex flex-col justify-between rounded-[22px] p-5`}>
          <div className="coin-holo" /><div className="coin-shine" />
          <div className="relative flex items-start justify-between">
            <span className="leading-tight"><span className="flex items-center gap-2 text-[15px] font-medium"><Horizon size={22} sun="var(--coin-sun)" line="currentColor" /> Pulpit</span><span className="mt-0.5 block text-[11px] opacity-65">{skin ? skin.name : `Karta ${tier.name.toLowerCase()}`}</span></span>
            <span className="text-right text-xs leading-tight">Level <b className="text-base font-medium">{level}</b><br /><span className="opacity-70 num">{xp}</span></span>
          </div>
          <div className="relative flex items-end justify-between gap-3">
            <div>
              <div className="coin-chip mb-3" />
              <p className="text-xs opacity-70">Monety</p>
              <p className="num coin-emboss text-[2.6rem] leading-none font-light tracking-tight"><CountUp value={coins} /></p>
            </div>
            <div className="text-right">
              <p data-streak-target="" className="flex items-center justify-end gap-1 text-sm"><Fire size={16} weight="fill" /> <span className="num">{streak}</span> {streak === 1 ? 'dzień' : 'dni'}</p>
              <p className="coin-emboss mt-1 text-xs tracking-[0.14em] uppercase opacity-80">{name}</p>
            </div>
          </div>
        </div>
        {/* back */}
        <div className="coin-face coin-back absolute inset-0 flex flex-col rounded-[22px] p-5 text-white" style={{ transform: 'rotateY(180deg)' }}>
          <div className="coin-shine" />
          <div className="coin-stripe -mx-5 mt-1 h-9" />
          <dl className="relative mt-4 grid flex-1 grid-cols-2 gap-x-4 gap-y-3">
            {stats.map(([k, v]) => (
              <div key={k}><dt className="text-[11px] text-white/55">{k}</dt><dd className="num text-xl font-light">{v}</dd></div>
            ))}
          </dl>
          <p className="relative text-right text-[11px] text-white/45">Stuknij, żeby obrócić</p>
        </div>
      </motion.button>
    </div>
  );
}
