// How long the opening scene still runs, so cards and counters can wait for it.
const INTRO_MS = 1500;
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const INTRO = typeof window !== 'undefined' && !sessionStorage.getItem('pulpit-intro') && !reduced() && !/[?&]nointro/.test(location.search);
export const INTRO_DURATION = INTRO_MS;
let introEnd = INTRO ? performance.now() + INTRO_MS + 400 : 0;
export function startIntro() { introEnd = performance.now() + INTRO_MS + 400; }
export function introDelay() { return Math.max(0, (introEnd - performance.now()) / 1000); }
